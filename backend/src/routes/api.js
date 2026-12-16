const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { Op } = require('sequelize');
const {
  User,
  Role,
  TourPackage,
  Schedule,
  Guide,
  Customer,
  Booking,
  BookingPayment,
  CashFlow,
  AppSetting,
  sequelize
} = require('../models');
const { authenticateToken, checkPermission, JWT_SECRET } = require('../middleware/auth');
const { logActivity } = require('../utils/activityLogger');
const { getIdrToMyrRate } = require('../utils/exchangeRate');
const dashboardExtraRoutes = require('./dashboardExtra');
const trashRoutes = require('./trash');

// ========================
// PUBLIC API (NO LOGIN)
// ========================

// GET Live Exchange Rate (IDR -> MYR with offline fallback)
router.get('/public/exchange-rate', async (req, res) => {
  try {
    const forceRefresh = req.query.refresh === '1';
    const data = await getIdrToMyrRate({ forceRefresh });
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET Public Settings
router.get('/public/settings', async (req, res) => {
  try {
    let setting = await AppSetting.findOne();
    if (!setting) {
      setting = await AppSetting.create({
        company_name: 'Daloka Travel Agent',
        whatsapp_number: require('../config/constants').DEFAULT_WHATSAPP_NUMBER,
        company_address: 'Jl. Pariwisata Nusantara No. 10, Indonesia',
        company_email: 'admin@dalokatravel.id',
        invoice_footer: 'Terima kasih telah mempercayakan perjalanan Anda bersama Daloka Travel Agent.'
      });
    }
    res.json({ success: true, data: setting });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET Published Tour Packages for Public Catalog
router.get('/public/packages', async (req, res) => {
  try {
    const packages = await TourPackage.findAll({
      where: { is_published: true },
      include: [
        {
          model: Schedule,
          as: 'schedules',
          where: { status: 'READY' },
          required: false
        }
      ],
      order: [['id', 'DESC']]
    });
    res.json({ success: true, data: packages });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET All Ready Departure Schedules across all packages
router.get('/public/ready-schedules', async (req, res) => {
  try {
    const schedules = await Schedule.findAll({
      where: { status: 'READY' },
      include: [
        {
          model: TourPackage,
          as: 'package',
          where: { is_published: true }
        }
      ],
      order: [['schedule_date', 'ASC'], ['start_time', 'ASC']]
    });

    res.json({ success: true, data: schedules });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Public lookup booking invoice by code
router.get('/public/bookings/:code', async (req, res) => {
  try {
    const booking = await Booking.findOne({
      where: { booking_code: req.params.code },
      include: [
        { model: Customer, as: 'customer' },
        { model: TourPackage, as: 'package' },
        { model: Schedule, as: 'schedule' },
        { model: Guide, as: 'guide' }
      ]
    });
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking tidak ditemukan.' });
    }
    res.json({ success: true, data: booking });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ========================
// AUTHENTICATION (HIDDEN LOGIN)
// ========================

router.post('/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ success: false, message: 'Username dan password wajib diisi.' });
    }

    const user = await User.findOne({
      where: { username },
      include: [{ model: Role, as: 'role' }]
    });

    if (!user) {
      return res.status(401).json({ success: false, message: 'Username atau password tidak sesuai.' });
    }

    if (!user.is_active) {
      return res.status(403).json({ success: false, message: 'Akun Anda dinonaktifkan oleh administrator.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Username atau password tidak sesuai.' });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, role_id: user.role_id },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    await logActivity({
      user,
      action: 'LOGIN',
      module: 'auth',
      target: user.username,
      details: `Login berhasil sebagai ${user.role?.name || 'Staff'}`
    });

    res.json({
      success: true,
      data: {
        token,
        user: {
          id: user.id,
          name: user.name,
          username: user.username,
          role_id: user.role_id,
          is_active: user.is_active,
          role: user.role
        }
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/auth/me', authenticateToken, (req, res) => {
  res.json({
    success: true,
    data: req.user
  });
});

// ========================
// DASHBOARD & STATS
// ========================

router.get('/dashboard/stats', authenticateToken, async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const bookingWhere = {};
    const cashWhere = {};

    if (startDate && endDate) {
      bookingWhere.booking_date = {
        [Op.between]: [new Date(`${startDate} 00:00:00`), new Date(`${endDate} 23:59:59`)]
      };
      cashWhere.transaction_date = {
        [Op.between]: [new Date(`${startDate} 00:00:00`), new Date(`${endDate} 23:59:59`)]
      };
    } else if (startDate) {
      bookingWhere.booking_date = { [Op.gte]: new Date(`${startDate} 00:00:00`) };
      cashWhere.transaction_date = { [Op.gte]: new Date(`${startDate} 00:00:00`) };
    } else if (endDate) {
      bookingWhere.booking_date = { [Op.lte]: new Date(`${endDate} 23:59:59`) };
      cashWhere.transaction_date = { [Op.lte]: new Date(`${endDate} 23:59:59`) };
    }

    const [bookings, cashFlows, readyCount, customerCount, recentBookings, upcomingSchedules] = await Promise.all([
      Booking.findAll({
        where: bookingWhere,
        include: [
          { model: TourPackage, as: 'package' },
          { model: Customer, as: 'customer' },
          { model: Schedule, as: 'schedule' }
        ]
      }),
      CashFlow.findAll({ where: cashWhere }),
      Schedule.count({ where: { status: 'READY' } }),
      Customer.count(),
      Booking.findAll({
        where: bookingWhere,
        limit: 8,
        order: [['id', 'DESC']],
        include: [
          { model: Customer, as: 'customer' },
          { model: TourPackage, as: 'package' },
          { model: Schedule, as: 'schedule' },
          { model: Guide, as: 'guide' }
        ]
      }),
      Schedule.findAll({
        where: { status: 'READY' },
        limit: 8,
        order: [['schedule_date', 'ASC']],
        include: [{ model: TourPackage, as: 'package' }]
      })
    ]);

    let totalRevenue = 0;
    const paymentBreakdown = {
      LUNAS: { count: 0, amount: 0 },
      DP: { count: 0, amount: 0 },
      BELUM_BAYAR: { count: 0, amount: 0 },
      totalReceivables: 0
    };
    const packageStats = {};
    const trendMap = {};

    const addTrendDay = (dateKey) => {
      if (!trendMap[dateKey]) {
        trendMap[dateKey] = { date: dateKey, revenue: 0, income: 0, expense: 0, bookings: 0 };
      }
      return trendMap[dateKey];
    };

    const unpaidAlerts = [];

    bookings.forEach((b) => {
      if (b.booking_status === 'DIBATALKAN') return;
      const total = parseFloat(b.total_cost) || 0;
      const rem = parseFloat(b.remaining_balance) || 0;
      totalRevenue += total;

      const status = b.payment_status || 'BELUM_BAYAR';
      if (paymentBreakdown[status]) {
        paymentBreakdown[status].count += 1;
        paymentBreakdown[status].amount += total;
      }
      if (status !== 'LUNAS') {
        paymentBreakdown.totalReceivables += rem > 0 ? rem : total;
        unpaidAlerts.push({
          id: b.id,
          booking_code: b.booking_code,
          customer_name: b.customer?.customer_name || '-',
          whatsapp_number: b.customer?.whatsapp_number || '',
          package_name: b.package?.package_name || '-',
          payment_status: status,
          remaining_balance: rem > 0 ? rem : total,
          schedule_date: b.schedule?.schedule_date || null
        });
      }

      if (b.package) {
        const pid = b.package.id;
        if (!packageStats[pid]) {
          packageStats[pid] = {
            package_id: pid,
            package_name: b.package.package_name,
            bookings: 0,
            pax: 0,
            revenue: 0
          };
        }
        packageStats[pid].bookings += 1;
        packageStats[pid].pax += Number(b.participant_count) || 0;
        packageStats[pid].revenue += total;
      }

      const dKey = b.booking_date ? new Date(b.booking_date).toISOString().slice(0, 10) : null;
      if (dKey) {
        const day = addTrendDay(dKey);
        day.revenue += total;
        day.bookings += 1;
      }
    });

    let totalIncome = 0;
    let totalExpense = 0;
    cashFlows.forEach((c) => {
      const val = parseFloat(c.amount) || 0;
      if (c.type === 'MASUK') totalIncome += val;
      else totalExpense += val;

      const dKey = c.transaction_date ? new Date(c.transaction_date).toISOString().slice(0, 10) : null;
      if (dKey) {
        const day = addTrendDay(dKey);
        if (c.type === 'MASUK') day.income += val;
        else day.expense += val;
      }
    });

    const dailyTrend = Object.values(trendMap)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-14);

    const topPackages = Object.values(packageStats)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    // Period comparison when date range is active
    let growth = null;
    if (startDate && endDate) {
      const startMs = new Date(`${startDate}T00:00:00`).getTime();
      const endMs = new Date(`${endDate}T23:59:59`).getTime();
      const span = Math.max(86400000, endMs - startMs);
      const prevStart = new Date(startMs - span - 1000);
      const prevEnd = new Date(startMs - 1000);

      const prevBookings = await Booking.findAll({
        where: {
          booking_date: { [Op.between]: [prevStart, prevEnd] },
          booking_status: { [Op.ne]: 'DIBATALKAN' }
        }
      });
      const prevRevenue = prevBookings.reduce((sum, b) => sum + (parseFloat(b.total_cost) || 0), 0);
      const prevCount = prevBookings.length;

      growth = {
        revenuePct: prevRevenue > 0 ? Math.round(((totalRevenue - prevRevenue) / prevRevenue) * 100) : null,
        bookingsPct: prevCount > 0 ? Math.round(((bookings.length - prevCount) / prevCount) * 100) : null
      };
    }

    // Operational alerts: bookings without guide
    const noGuideBookings = bookings.filter((b) => b.booking_status !== 'DIBATALKAN' && !b.guide_id);

    res.json({
      success: true,
      data: {
        totalBookings: bookings.length,
        totalRevenue,
        totalIncome,
        totalExpense,
        saldoBersih: totalIncome - totalExpense,
        totalReadySchedules: readyCount,
        totalCustomers: customerCount,
        recentBookings,
        upcomingSchedules,
        paymentBreakdown,
        dailyTrend,
        topPackages,
        growth,
        operationalAlerts: {
          unpaidCount: unpaidAlerts.length,
          unpaidList: unpaidAlerts.slice(0, 6),
          noGuideCount: noGuideBookings.length
        }
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ========================
// IMAGE UPLOAD (REST)
// ========================

const ALLOWED_IMAGE_MIMES = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif'
};

router.post('/upload', authenticateToken, async (req, res) => {
  try {
    const { data } = req.body;
    if (!data || typeof data !== 'string') {
      return res.status(400).json({ success: false, message: 'Image data is required.' });
    }

    const match = data.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
    if (!match) {
      return res.status(400).json({ success: false, message: 'Invalid image format. Please upload a valid image file.' });
    }

    const mimeType = match[1].toLowerCase();
    const ext = ALLOWED_IMAGE_MIMES[mimeType];
    if (!ext) {
      return res.status(400).json({ success: false, message: 'Unsupported image type. Allowed: JPG, PNG, WEBP, GIF, AVIF.' });
    }

    const buffer = Buffer.from(match[2], 'base64');
    const maxBytes = 5 * 1024 * 1024;
    if (buffer.length > maxBytes) {
      return res.status(400).json({ success: false, message: 'Image size exceeds 5MB limit.' });
    }

    const uploadDir = path.join(__dirname, '../../uploads/packages');
    fs.mkdirSync(uploadDir, { recursive: true });

    const uniqueName = `pkg-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
    const filePath = path.join(uploadDir, uniqueName);
    fs.writeFileSync(filePath, buffer);

    res.status(201).json({
      success: true,
      url: `/uploads/packages/${uniqueName}`
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ========================
// PACKAGES (REST)
// ========================

router.get('/packages', authenticateToken, checkPermission('packages', 'view'), async (req, res) => {
  try {
    const packages = await TourPackage.findAll({
      include: [{ model: Schedule, as: 'schedules' }],
      order: [['id', 'DESC']]
    });
    res.json({ success: true, data: packages });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/packages', authenticateToken, checkPermission('packages', 'add'), async (req, res) => {
  try {
    const { package_name, price, description, visit_list, included_amenities, image_url, is_published } = req.body;
    const pkg = await TourPackage.create({
      package_name,
      price,
      description,
      visit_list,
      included_amenities,
      image_url,
      is_published
    });
    res.status(201).json({ success: true, data: pkg });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.put('/packages/:id', authenticateToken, checkPermission('packages', 'edit'), async (req, res) => {
  try {
    const pkg = await TourPackage.findByPk(req.params.id);
    if (!pkg) return res.status(404).json({ success: false, message: 'Paket tidak ditemukan.' });
    const { package_name, price, description, visit_list, included_amenities, image_url, is_published } = req.body;
    await pkg.update({
      ...(package_name !== undefined && { package_name }),
      ...(price !== undefined && { price }),
      ...(description !== undefined && { description }),
      ...(visit_list !== undefined && { visit_list }),
      ...(included_amenities !== undefined && { included_amenities }),
      ...(image_url !== undefined && { image_url }),
      ...(is_published !== undefined && { is_published })
    });
    res.json({ success: true, data: pkg });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/packages/:id', authenticateToken, checkPermission('packages', 'delete'), async (req, res) => {
  try {
    const pkg = await TourPackage.findByPk(req.params.id);
    if (!pkg) return res.status(404).json({ success: false, message: 'Paket tidak ditemukan.' });
    await pkg.destroy();
    res.json({ success: true, message: 'Paket berhasil dihapus.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ========================
// SCHEDULES (REST)
// ========================

router.get('/schedules', authenticateToken, checkPermission('schedules', 'view'), async (req, res) => {
  try {
    const { packageId, status } = req.query;
    const where = {};
    if (packageId) where.package_id = packageId;
    if (status) where.status = status;

    const schedules = await Schedule.findAll({
      where,
      include: [{ model: TourPackage, as: 'package' }],
      order: [['schedule_date', 'ASC']]
    });
    res.json({ success: true, data: schedules });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/schedules', authenticateToken, checkPermission('schedules', 'add'), async (req, res) => {
  try {
    const { package_id, schedule_date, start_time, end_time, status } = req.body;
    const schedule = await Schedule.create({
      package_id,
      schedule_date,
      start_time,
      end_time,
      status: status || 'READY'
    });
    const result = await Schedule.findByPk(schedule.id, {
      include: [{ model: TourPackage, as: 'package' }]
    });
    res.status(201).json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.put('/schedules/:id', authenticateToken, checkPermission('schedules', 'edit'), async (req, res) => {
  try {
    const schedule = await Schedule.findByPk(req.params.id);
    if (!schedule) return res.status(404).json({ success: false, message: 'Jadwal tidak ditemukan.' });
    const { package_id, schedule_date, start_time, end_time, status } = req.body;
    await schedule.update({
      ...(package_id !== undefined && { package_id }),
      ...(schedule_date !== undefined && { schedule_date }),
      ...(start_time !== undefined && { start_time }),
      ...(end_time !== undefined && { end_time }),
      ...(status !== undefined && { status })
    });
    const result = await Schedule.findByPk(schedule.id, {
      include: [{ model: TourPackage, as: 'package' }]
    });
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/schedules/:id', authenticateToken, checkPermission('schedules', 'delete'), async (req, res) => {
  try {
    const schedule = await Schedule.findByPk(req.params.id);
    if (!schedule) return res.status(404).json({ success: false, message: 'Jadwal tidak ditemukan.' });
    await schedule.destroy();
    res.json({ success: true, message: 'Jadwal berhasil dihapus.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ========================
// GUIDES (REST)
// ========================

router.get('/guides', authenticateToken, checkPermission('guides', 'view'), async (req, res) => {
  try {
    const guides = await Guide.findAll({ order: [['guide_name', 'ASC']] });
    res.json({ success: true, data: guides });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/guides', authenticateToken, checkPermission('guides', 'add'), async (req, res) => {
  try {
    const { guide_name, phone, status } = req.body;
    const guide = await Guide.create({ guide_name, phone, status: status || 'AVAILABLE' });
    res.status(201).json({ success: true, data: guide });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.put('/guides/:id', authenticateToken, checkPermission('guides', 'edit'), async (req, res) => {
  try {
    const guide = await Guide.findByPk(req.params.id);
    if (!guide) return res.status(404).json({ success: false, message: 'Guide tidak ditemukan.' });
    const { guide_name, phone, status } = req.body;
    await guide.update({
      ...(guide_name !== undefined && { guide_name }),
      ...(phone !== undefined && { phone }),
      ...(status !== undefined && { status })
    });
    res.json({ success: true, data: guide });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/guides/:id', authenticateToken, checkPermission('guides', 'delete'), async (req, res) => {
  try {
    const guide = await Guide.findByPk(req.params.id);
    if (!guide) return res.status(404).json({ success: false, message: 'Guide tidak ditemukan.' });
    await guide.destroy();
    res.json({ success: true, message: 'Guide berhasil dihapus.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ========================
// CUSTOMERS (REST)
// ========================

router.get('/customers', authenticateToken, checkPermission('customers', 'view'), async (req, res) => {
  try {
    const customers = await Customer.findAll({
      include: [
        {
          model: Booking,
          as: 'bookings',
          include: [
            { model: Customer, as: 'customer' },
            { model: TourPackage, as: 'package' },
            { model: Schedule, as: 'schedule' },
            { model: Guide, as: 'guide' }
          ]
        }
      ],
      order: [['id', 'DESC']]
    });
    res.json({ success: true, data: customers });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ========================
// BOOKINGS (REST)
// ========================

router.get('/bookings', authenticateToken, checkPermission('bookings', 'view'), async (req, res) => {
  try {
    const { search, startDate, endDate, status, paymentStatus } = req.query;
    const where = {};

    if (status) where.booking_status = status;
    if (paymentStatus) where.payment_status = paymentStatus;

    if (startDate && endDate) {
      where.booking_date = {
        [Op.between]: [new Date(`${startDate} 00:00:00`), new Date(`${endDate} 23:59:59`)]
      };
    } else if (startDate) {
      where.booking_date = { [Op.gte]: new Date(`${startDate} 00:00:00`) };
    } else if (endDate) {
      where.booking_date = { [Op.lte]: new Date(`${endDate} 23:59:59`) };
    }

    if (search && search.trim() !== '') {
      const term = `%${search.trim()}%`;
      where[Op.or] = [
        { booking_code: { [Op.like]: term } },
        { '$customer.customer_name$': { [Op.like]: term } },
        { '$package.package_name$': { [Op.like]: term } }
      ];
    }

    const bookings = await Booking.findAll({
      where,
      include: [
        { model: Customer, as: 'customer' },
        { model: TourPackage, as: 'package' },
        { model: Schedule, as: 'schedule' },
        { model: Guide, as: 'guide' }
      ],
      order: [['id', 'DESC']]
    });
    res.json({ success: true, data: bookings });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/bookings', authenticateToken, checkPermission('bookings', 'add'), async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const {
      customer_id,
      customer_name,
      whatsapp_number,
      package_id,
      schedule_id,
      guide_id,
      participant_count,
      dp_amount,
      payment_method,
      booking_status,
      additional_cost,
      additional_cost_note
    } = req.body;

    let customer;
    if (customer_id) {
      customer = await Customer.findByPk(customer_id, { transaction: t });
    }
    if (!customer) {
      customer = await Customer.findOne({ where: { whatsapp_number }, transaction: t });
      if (!customer) {
        customer = await Customer.create({ customer_name, whatsapp_number }, { transaction: t });
      }
    }

    const pkg = await TourPackage.findByPk(package_id, { transaction: t });
    if (!pkg) throw new Error('Paket tidak ditemukan.');

    const schedule = await Schedule.findByPk(schedule_id, { transaction: t });
    if (!schedule) throw new Error('Jadwal tidak ditemukan.');
    if (String(schedule.package_id) !== String(pkg.id)) {
      throw new Error('Jadwal yang dipilih tidak sesuai dengan paket wisata.');
    }
    if (schedule.status === 'FULL') {
      throw new Error('Jadwal yang dipilih sudah berstatus FULL.');
    }

    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const bookingCode = `DLK-${dateStr}-${randomNum}`;

    const paxCount = Math.max(1, parseInt(participant_count, 10) || 1);
    const baseCost = (parseFloat(pkg.price) || 0) * paxCount;
    const addCost = Math.max(0, parseFloat(additional_cost) || 0);
    const totalCost = baseCost + addCost;
    const dp = Math.max(0, parseFloat(dp_amount) || 0);
    const minDp = totalCost * 0.5;
    if (dp + 0.01 < minDp) {
      throw new Error(`Minimal DP wajib 50% dari total biaya (Rp ${Math.ceil(minDp).toLocaleString('id-ID')}).`);
    }
    const remaining = Math.max(0, totalCost - dp);

    let paymentStatus = 'BELUM_BAYAR';
    if (dp >= totalCost && totalCost > 0) {
      paymentStatus = 'LUNAS';
    } else if (dp > 0) {
      paymentStatus = 'DP';
    }

    const booking = await Booking.create({
      booking_code: bookingCode,
      booking_date: new Date(),
      participant_count: participant_count || 1,
      total_cost: totalCost,
      dp_amount: dp,
      additional_cost: addCost,
      additional_cost_note: additional_cost_note || null,
      remaining_balance: remaining,
      payment_method: payment_method || 'Transfer Bank',
      payment_status: paymentStatus,
      booking_status: booking_status || 'CONFIRMED',
      customer_id: customer.id,
      package_id: pkg.id,
      schedule_id: schedule.id,
      guide_id: guide_id || null
    }, { transaction: t });

    // Auto record cash flow if DP paid
    if (dp > 0) {
      await CashFlow.create({
        type: 'MASUK',
        amount: dp,
        description: `Pembayaran ${paymentStatus} Booking ${bookingCode} - ${customer.customer_name} (${pkg.package_name}) via ${payment_method}`,
        transaction_date: new Date(),
        booking_id: booking.id,
        created_by: req.user ? req.user.id : null
      }, { transaction: t });
    }

    await t.commit();

    const createdBooking = await Booking.findByPk(booking.id, {
      include: [
        { model: Customer, as: 'customer' },
        { model: TourPackage, as: 'package' },
        { model: Schedule, as: 'schedule' },
        { model: Guide, as: 'guide' }
      ]
    });

    res.status(201).json({ success: true, data: createdBooking });
  } catch (err) {
    await t.rollback();
    res.status(400).json({ success: false, message: err.message });
  }
});

// Update booking (including Biaya Tambahan Lapangan & Pelunasan)
router.put('/bookings/:id', authenticateToken, checkPermission('bookings', 'edit'), async (req, res) => {
  try {
    const booking = await Booking.findByPk(req.params.id, {
      include: [{ model: TourPackage, as: 'package' }, { model: Schedule, as: 'schedule' }]
    });
    if (!booking) return res.status(404).json({ success: false, message: 'Booking tidak ditemukan.' });

    const previousPaymentStatus = booking.payment_status;
    const previousDp = parseFloat(booking.dp_amount) || 0;
    const previousAddCost = parseFloat(booking.additional_cost) || 0;

    let {
      participant_count,
      guide_id,
      payment_method,
      payment_status,
      booking_status,
      dp_amount,
      additional_cost,
      additional_cost_note
    } = req.body;

    let totalCost = parseFloat(booking.total_cost) || 0;
    let dp = dp_amount !== undefined ? Math.max(0, parseFloat(dp_amount) || 0) : previousDp;
    let addCost = additional_cost !== undefined ? Math.max(0, parseFloat(additional_cost) || 0) : previousAddCost;

    if (participant_count !== undefined) {
      const pCount = Math.max(1, parseInt(participant_count, 10) || 1);
      const pkgPrice = parseFloat(booking.package?.price) || 0;
      totalCost = (pkgPrice * pCount) + addCost;
    } else if (additional_cost !== undefined) {
      const baseCost = Math.max(0, totalCost - previousAddCost);
      totalCost = baseCost + addCost;
    }

    let payStatus = payment_status || booking.payment_status;
    if (payment_status === undefined) {
      if (dp >= totalCost && totalCost > 0) {
        payStatus = 'LUNAS';
      } else if (dp > 0) {
        payStatus = 'DP';
      } else {
        payStatus = 'BELUM_BAYAR';
      }
    } else if (payStatus === 'LUNAS' && dp_amount === undefined && dp < totalCost) {
      dp = totalCost;
    }

    const remaining = payStatus === 'LUNAS' ? 0 : Math.max(0, totalCost - dp);

    await booking.update({
      participant_count: participant_count !== undefined ? Math.max(1, parseInt(participant_count, 10) || 1) : booking.participant_count,
      guide_id: guide_id !== undefined ? (guide_id || null) : booking.guide_id,
      payment_method: payment_method || booking.payment_method,
      payment_status: payStatus,
      booking_status: booking_status || booking.booking_status,
      dp_amount: dp,
      additional_cost: addCost,
      additional_cost_note: additional_cost_note !== undefined ? additional_cost_note : booking.additional_cost_note,
      total_cost: totalCost,
      remaining_balance: remaining
    });

    // Auto cashflow & payment record on status change to LUNAS
    if (payStatus === 'LUNAS' && previousPaymentStatus !== 'LUNAS') {
      const settlement = Math.max(0, totalCost - previousDp);
      if (settlement > 0) {
        await BookingPayment.create({
          booking_id: booking.id,
          amount: settlement,
          payment_method: payment_method || booking.payment_method,
          payment_date: new Date().toISOString().slice(0, 10),
          note: 'Pelunasan booking',
          recorded_by: req.user ? req.user.id : null
        });
        await CashFlow.create({
          type: 'MASUK',
          amount: settlement,
          description: `Pelunasan Sisa Booking ${booking.booking_code} via ${booking.payment_method}`,
          transaction_date: new Date(),
          booking_id: booking.id,
          created_by: req.user ? req.user.id : null
        });
      }
    }

    const updated = await Booking.findByPk(booking.id, {
      include: [
        { model: Customer, as: 'customer' },
        { model: TourPackage, as: 'package' },
        { model: Schedule, as: 'schedule' },
        { model: Guide, as: 'guide' }
      ]
    });

    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Reschedule specific customer's booking schedule WITHOUT modifying master Schedule rows
router.post('/bookings/:id/reschedule', authenticateToken, checkPermission('bookings', 'edit'), async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { schedule_id, new_date, start_time, end_time, reschedule_note } = req.body;
    if (!new_date && !schedule_id) {
      throw new Error('Tanggal keberangkatan baru wajib diisi.');
    }

    const booking = await Booking.findByPk(req.params.id, {
      include: [
        { model: Customer, as: 'customer' },
        { model: TourPackage, as: 'package' },
        { model: Schedule, as: 'schedule' }
      ],
      transaction: t
    });
    if (!booking) {
      await t.rollback();
      return res.status(404).json({ success: false, message: 'Booking tidak ditemukan.' });
    }

    if (booking.booking_status === 'DIBATALKAN' || booking.booking_status === 'SELESAI') {
      throw new Error(`Booking dengan status ${booking.booking_status} tidak dapat di-reschedule.`);
    }

    let nextDate = new_date ? String(new_date).slice(0, 10) : null;
    let nextStart = start_time || booking.custom_start_time || booking.schedule?.start_time || '06:00:00';
    let nextEnd = end_time || booking.custom_end_time || booking.schedule?.end_time || '17:00:00';

    if (nextStart && nextStart.length === 5) nextStart = `${nextStart}:00`;
    if (nextEnd && nextEnd.length === 5) nextEnd = `${nextEnd}:00`;

    if (!nextDate && schedule_id) {
      const targetSchedule = await Schedule.findByPk(schedule_id, { transaction: t });
      if (!targetSchedule) {
        throw new Error('Jadwal tujuan tidak ditemukan.');
      }
      if (String(targetSchedule.package_id) !== String(booking.package_id)) {
        throw new Error('Jadwal baru harus berasal dari paket wisata yang sama.');
      }
      nextDate = String(targetSchedule.schedule_date).slice(0, 10);
      nextStart = targetSchedule.start_time;
      nextEnd = targetSchedule.end_time;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(nextDate || '')) {
      throw new Error('Format tanggal reschedule tidak valid (gunakan YYYY-MM-DD).');
    }

    const currentEffectiveDate = String(booking.custom_schedule_date || booking.schedule?.schedule_date || '').slice(0, 10);
    const currentEffectiveStart = String(booking.custom_start_time || booking.schedule?.start_time || '').slice(0, 5);
    const currentEffectiveEnd = String(booking.custom_end_time || booking.schedule?.end_time || '').slice(0, 5);
    if (
      nextDate === currentEffectiveDate &&
      String(nextStart).slice(0, 5) === currentEffectiveStart &&
      String(nextEnd).slice(0, 5) === currentEffectiveEnd
    ) {
      throw new Error('Jadwal baru tidak boleh sama dengan jadwal customer saat ini.');
    }

    // Update ONLY this customer's booking columns (master Schedule row remains untouched)
    await booking.update(
      {
        custom_schedule_date: nextDate,
        custom_start_time: nextStart,
        custom_end_time: nextEnd,
        reschedule_note: reschedule_note ? String(reschedule_note).trim() : null
      },
      { transaction: t }
    );
    await t.commit();

    const customerName = booking.customer?.customer_name || `Booking #${booking.id}`;
    await logActivity({
      user: req.user,
      action: 'UPDATE',
      module: 'bookings',
      targetId: booking.id,
      targetLabel: `${booking.booking_code} (${customerName})`,
      details: `Reschedule khusus customer ${customerName} ke ${nextDate} (${String(nextStart).slice(0, 5)}-${String(nextEnd).slice(0, 5)} WIB)${reschedule_note ? ` — Catatan: ${reschedule_note}` : ''}`
    });

    const updated = await Booking.findByPk(booking.id, {
      include: [
        { model: Customer, as: 'customer' },
        { model: TourPackage, as: 'package' },
        { model: Schedule, as: 'schedule' },
        { model: Guide, as: 'guide' }
      ]
    });

    res.json({ success: true, data: updated });
  } catch (err) {
    await t.rollback();
    res.status(400).json({ success: false, message: err.message });
  }
});

router.delete('/bookings/:id', authenticateToken, checkPermission('bookings', 'delete'), async (req, res) => {
  try {
    const booking = await Booking.findByPk(req.params.id);
    if (!booking) return res.status(404).json({ success: false, message: 'Booking tidak ditemukan.' });

    await booking.destroy();
    res.json({ success: true, message: 'Booking berhasil dihapus.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ========================
// CASH FLOWS (REST)
// ========================

router.get('/cash-flows', authenticateToken, checkPermission('cash_flows', 'view'), async (req, res) => {
  try {
    const { startDate, endDate, search } = req.query;
    const where = {};

    if (startDate && endDate) {
      where.transaction_date = {
        [Op.between]: [new Date(`${startDate} 00:00:00`), new Date(`${endDate} 23:59:59`)]
      };
    } else if (startDate) {
      where.transaction_date = { [Op.gte]: new Date(`${startDate} 00:00:00`) };
    } else if (endDate) {
      where.transaction_date = { [Op.lte]: new Date(`${endDate} 23:59:59`) };
    }
    if (search && search.trim() !== '') {
      where.description = { [Op.like]: `%${search.trim()}%` };
    }

    const flows = await CashFlow.findAll({
      where,
      include: [
        { model: Booking, as: 'booking' },
        { model: User, as: 'creator' }
      ],
      order: [['transaction_date', 'DESC'], ['id', 'DESC']]
    });

    let totalMasuk = 0;
    let totalKeluar = 0;
    flows.forEach(f => {
      const val = parseFloat(f.amount) || 0;
      if (f.type === 'MASUK') totalMasuk += val;
      else totalKeluar += val;
    });

    res.json({
      success: true,
      data: flows,
      summary: {
        totalMasuk,
        totalKeluar,
        saldoBersih: totalMasuk - totalKeluar,
        count: flows.length
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/cash-flows', authenticateToken, checkPermission('cash_flows', 'add'), async (req, res) => {
  try {
    const { type, amount, description, transaction_date, booking_id } = req.body;
    const flow = await CashFlow.create({
      type,
      amount,
      description,
      transaction_date: transaction_date || new Date(),
      booking_id: booking_id || null,
      created_by: req.user ? req.user.id : null
    });
    res.status(201).json({ success: true, data: flow });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/cash-flows/:id', authenticateToken, checkPermission('cash_flows', 'delete'), async (req, res) => {
  try {
    const flow = await CashFlow.findByPk(req.params.id);
    if (!flow) return res.status(404).json({ success: false, message: 'Transaksi tidak ditemukan.' });
    await flow.destroy();
    res.json({ success: true, message: 'Transaksi kas berhasil dihapus.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ========================
// ROLES & USERS (RBAC REST)
// ========================

router.get('/roles', authenticateToken, checkPermission('users_roles', 'view'), async (req, res) => {
  try {
    const roles = await Role.findAll({ order: [['id', 'ASC']] });
    res.json({ success: true, data: roles });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/roles', authenticateToken, checkPermission('users_roles', 'add'), async (req, res) => {
  try {
    const { name, description, permissions } = req.body;
    const existing = await Role.findOne({ where: { name }, paranoid: false });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: existing.deleted_at
          ? `Peran "${name}" ada di Trash (soft-delete). Silakan restore terlebih dahulu.`
          : `Peran "${name}" sudah ada.`
      });
    }
    const role = await Role.create({ name, description, permissions });
    res.status(201).json({ success: true, data: role });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.put('/roles/:id', authenticateToken, checkPermission('users_roles', 'edit'), async (req, res) => {
  try {
    const role = await Role.findByPk(req.params.id);
    if (!role) return res.status(404).json({ success: false, message: 'Peran tidak ditemukan.' });
    const { name, description, permissions } = req.body;
    await role.update({
      ...(name !== undefined && { name }),
      ...(description !== undefined && { description }),
      ...(permissions !== undefined && { permissions })
    });
    res.json({ success: true, data: role });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/roles/:id', authenticateToken, checkPermission('users_roles', 'delete'), async (req, res) => {
  try {
    const role = await Role.findByPk(req.params.id);
    if (!role) return res.status(404).json({ success: false, message: 'Peran tidak ditemukan.' });
    if (role.name === 'MASTER_ADMIN' || role.name === 'Master Admin') {
      return res.status(400).json({ success: false, message: 'Peran Master Admin tidak dapat dihapus.' });
    }
    const count = await User.count({ where: { role_id: role.id } });
    if (count > 0) {
      return res.status(400).json({
        success: false,
        message: `Tidak dapat menghapus peran: Masih terdapat ${count} pengguna yang menggunakan peran ini.`
      });
    }
    await role.destroy();
    res.json({ success: true, message: 'Peran berhasil dihapus.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/users', authenticateToken, checkPermission('users_roles', 'view'), async (req, res) => {
  try {
    const users = await User.findAll({
      include: [{ model: Role, as: 'role' }],
      attributes: { exclude: ['password'] },
      order: [['id', 'ASC']]
    });
    res.json({ success: true, data: users });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/users', authenticateToken, checkPermission('users_roles', 'add'), async (req, res) => {
  try {
    const { name, username, password, role_id, is_active } = req.body;
    const existing = await User.findOne({ where: { username }, paranoid: false });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: existing.deleted_at
          ? `Username "${username}" ada di Trash (soft-delete). Silakan restore terlebih dahulu.`
          : 'Username sudah digunakan.'
      });
    }
    const user = await User.create({
      name,
      username,
      password,
      role_id,
      is_active: is_active !== undefined ? is_active : true
    });
    const result = await User.findByPk(user.id, {
      include: [{ model: Role, as: 'role' }],
      attributes: { exclude: ['password'] }
    });
    res.status(201).json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.put('/users/:id', authenticateToken, checkPermission('users_roles', 'edit'), async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan.' });

    const { name, username, password, role_id, is_active } = req.body;
    const updateData = {
      ...(name !== undefined && { name }),
      ...(username !== undefined && { username }),
      ...(role_id !== undefined && { role_id }),
      ...(is_active !== undefined && { is_active })
    };
    if (password) {
      updateData.password = password;
    }

    if (updateData.username && updateData.username !== user.username) {
      const existing = await User.findOne({ where: { username: updateData.username }, paranoid: false });
      if (existing) {
        return res.status(400).json({
          success: false,
          message: existing.deleted_at
            ? `Username "${updateData.username}" ada di Trash (soft-delete). Silakan restore terlebih dahulu.`
            : 'Username sudah digunakan.'
        });
      }
    }

    await user.update(updateData);
    const result = await User.findByPk(user.id, {
      include: [{ model: Role, as: 'role' }],
      attributes: { exclude: ['password'] }
    });
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/users/:id', authenticateToken, checkPermission('users_roles', 'delete'), async (req, res) => {
  try {
    if (req.user && String(req.params.id) === String(req.user.id)) {
      return res.status(400).json({ success: false, message: 'Tidak dapat menghapus akun yang sedang digunakan.' });
    }
    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan.' });
    await user.destroy();
    res.json({ success: true, message: 'Pengguna berhasil dihapus.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// App settings CMS update
router.put('/settings', authenticateToken, checkPermission('packages', 'edit'), async (req, res) => {
  try {
    const { company_name, whatsapp_number, company_address, company_email, instagram_url, invoice_footer } = req.body;
    const payload = {
      ...(company_name !== undefined && { company_name }),
      ...(whatsapp_number !== undefined && { whatsapp_number }),
      ...(company_address !== undefined && { company_address }),
      ...(company_email !== undefined && { company_email }),
      ...(instagram_url !== undefined && { instagram_url }),
      ...(invoice_footer !== undefined && { invoice_footer })
    };
    let setting = await AppSetting.findOne();
    if (!setting) {
      setting = await AppSetting.create(payload);
    } else {
      await setting.update(payload);
    }
    res.json({ success: true, data: setting });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.use('/', dashboardExtraRoutes);
router.use('/', trashRoutes);

module.exports = router;

