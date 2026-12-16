const express = require('express');
const router = express.Router();
const { Op } = require('sequelize');
const {
  User,
  Role,
  TourPackage,
  Schedule,
  Guide,
  Customer,
  Booking,
  CashFlow,
  ActivityLog,
  BookingPayment,
  PromoCode,
  Testimonial,
  Faq
} = require('../models');
const { authenticateToken, checkPermission, hasPermission } = require('../middleware/auth');
const { logActivity } = require('../utils/activityLogger');

// ========================
// SELF-SERVICE PROFILE & PASSWORD
// ========================

router.put('/auth/profile', authenticateToken, async (req, res) => {
  try {
    const { name } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Nama lengkap wajib diisi.' });
    }
    const user = await User.findByPk(req.user.id, { include: [{ model: Role, as: 'role' }] });
    if (!user) return res.status(404).json({ success: false, message: 'User tidak ditemukan.' });

    await user.update({ name: name.trim() });
    await logActivity({
      user: req.user,
      action: 'UPDATE',
      module: 'auth',
      target: user.username,
      details: `Memperbarui nama profil menjadi "${user.name}"`
    });

    res.json({
      success: true,
      data: {
        id: user.id,
        name: user.name,
        username: user.username,
        role_id: user.role_id,
        is_active: user.is_active,
        role: user.role
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/auth/change-password', authenticateToken, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password lama dan password baru (minimal 6 karakter) wajib diisi.'
      });
    }

    const user = await User.findByPk(req.user.id);
    if (!user) return res.status(404).json({ success: false, message: 'User tidak ditemukan.' });

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Password lama tidak sesuai.' });
    }

    user.password = newPassword;
    await user.save();

    await logActivity({
      user: req.user,
      action: 'UPDATE',
      module: 'auth',
      target: user.username,
      details: 'Mengubah password akun secara mandiri'
    });

    res.json({ success: true, message: 'Password berhasil diperbarui.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ========================
// GLOBAL COMMAND SEARCH (Ctrl+K)
// ========================

router.get('/dashboard/search', authenticateToken, async (req, res) => {
  try {
    const q = (req.query.q || '').trim();
    if (!q) {
      return res.json({ success: true, data: { bookings: [], customers: [], packages: [], schedules: [] } });
    }

    const like = { [Op.like]: `%${q}%` };
    const canBookings = hasPermission(req.user, 'bookings', 'view');
    const canCustomers = hasPermission(req.user, 'customers', 'view');
    const canPackages = hasPermission(req.user, 'packages', 'view');
    const canSchedules = hasPermission(req.user, 'schedules', 'view');

    const [bookings, customers, packages, schedules] = await Promise.all([
      canBookings
        ? Booking.findAll({
            where: { booking_code: like },
            limit: 5,
            include: [{ model: Customer, as: 'customer' }, { model: TourPackage, as: 'package' }],
            order: [['id', 'DESC']]
          })
        : Promise.resolve([]),
      canCustomers
        ? Customer.findAll({
            where: { [Op.or]: [{ customer_name: like }, { whatsapp_number: like }] },
            limit: 5,
            order: [['id', 'DESC']]
          })
        : Promise.resolve([]),
      canPackages
        ? TourPackage.findAll({
            where: { [Op.or]: [{ package_name: like }, { visit_list: like }] },
            limit: 5,
            order: [['id', 'DESC']]
          })
        : Promise.resolve([]),
      canSchedules
        ? Schedule.findAll({
            limit: 5,
            include: [{
              model: TourPackage,
              as: 'package',
              where: { package_name: like }
            }],
            order: [['schedule_date', 'ASC']]
          })
        : Promise.resolve([])
    ]);

    res.json({
      success: true,
      data: { bookings, customers, packages, schedules }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ========================
// PASSENGER MANIFEST & TRIP PROFITABILITY
// ========================

router.get('/schedules/:id/manifest', authenticateToken, checkPermission('schedules', 'view'), async (req, res) => {
  try {
    const schedule = await Schedule.findByPk(req.params.id, {
      include: [{ model: TourPackage, as: 'package' }]
    });
    if (!schedule) {
      return res.status(404).json({ success: false, message: 'Jadwal tidak ditemukan.' });
    }

    const bookings = await Booking.findAll({
      where: {
        schedule_id: schedule.id,
        booking_status: { [Op.ne]: 'DIBATALKAN' }
      },
      include: [
        { model: Customer, as: 'customer' },
        { model: Guide, as: 'guide' }
      ],
      order: [['id', 'ASC']]
    });

    res.json({
      success: true,
      data: {
        schedule,
        bookings,
        totalPax: bookings.reduce((acc, b) => acc + (Number(b.participant_count) || 0), 0),
        totalRevenue: bookings.reduce((acc, b) => acc + (parseFloat(b.total_cost) || 0), 0)
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/analytics/profitability', authenticateToken, checkPermission('cash_flows', 'view'), async (req, res) => {
  try {
    const [packages, bookings, cashFlows] = await Promise.all([
      TourPackage.findAll({ order: [['id', 'DESC']] }),
      Booking.findAll({ where: { booking_status: { [Op.ne]: 'DIBATALKAN' } } }),
      CashFlow.findAll()
    ]);

    const pkgMap = {};
    packages.forEach((p) => {
      pkgMap[p.id] = {
        package_id: p.id,
        package_name: p.package_name,
        booking_count: 0,
        total_pax: 0,
        gross_revenue: 0,
        collected_cash: 0,
        receivables: 0
      };
    });

    bookings.forEach((b) => {
      const entry = pkgMap[b.package_id];
      if (!entry) return;
      entry.booking_count += 1;
      entry.total_pax += Number(b.participant_count) || 0;
      const total = parseFloat(b.total_cost) || 0;
      const rem = parseFloat(b.remaining_balance) || 0;
      entry.gross_revenue += total;
      if (b.payment_status === 'LUNAS') {
        entry.collected_cash += total;
      } else {
        entry.collected_cash += Math.max(0, total - rem);
        entry.receivables += rem;
      }
    });

    const bookingToPkg = {};
    bookings.forEach((b) => { bookingToPkg[b.id] = b.package_id; });

    let totalExpense = 0;
    let totalIncome = 0;
    cashFlows.forEach((c) => {
      const val = parseFloat(c.amount) || 0;
      if (c.type === 'MASUK') totalIncome += val;
      else totalExpense += val;
    });

    const byPackage = Object.values(pkgMap).sort((a, b) => b.gross_revenue - a.gross_revenue);

    res.json({
      success: true,
      data: {
        byPackage,
        summary: {
          totalIncome,
          totalExpense,
          netCash: totalIncome - totalExpense
        }
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ========================
// BOOKING INSTALLMENTS / PAYMENTS (CICILAN)
// ========================

router.get('/bookings/:id/payments', authenticateToken, checkPermission('bookings', 'view'), async (req, res) => {
  try {
    const payments = await BookingPayment.findAll({
      where: { booking_id: req.params.id },
      include: [{ model: User, as: 'recorder', attributes: ['id', 'name', 'username'] }],
      order: [['payment_date', 'DESC'], ['id', 'DESC']]
    });
    res.json({ success: true, data: payments });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/bookings/:id/payments', authenticateToken, checkPermission('bookings', 'edit'), async (req, res) => {
  try {
    const booking = await Booking.findByPk(req.params.id, {
      include: [{ model: Customer, as: 'customer' }]
    });
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking tidak ditemukan.' });
    }

    if (booking.booking_status === 'DIBATALKAN') {
      return res.status(400).json({ success: false, message: 'Tidak dapat mencatat pembayaran untuk booking yang dibatalkan.' });
    }

    const amount = parseFloat(req.body.amount) || 0;
    if (amount <= 0) {
      return res.status(400).json({ success: false, message: 'Nominal pembayaran harus lebih dari 0.' });
    }

    const paymentDate = req.body.payment_date || new Date().toISOString().slice(0, 10);
    const paymentMethod = req.body.payment_method || booking.payment_method || 'Transfer Bank';
    const note = req.body.note || 'Pembayaran cicilan/pelunasan';

    const payment = await BookingPayment.create({
      booking_id: booking.id,
      amount,
      payment_method: paymentMethod,
      payment_date: paymentDate,
      note,
      recorded_by: req.user.id
    });

    // Recalculate dp_amount & remaining_balance
    const newDp = (parseFloat(booking.dp_amount) || 0) + amount;
    const totalCost = parseFloat(booking.total_cost) || 0;
    const newRemaining = Math.max(0, totalCost - newDp);
    const newStatus = newRemaining <= 0 ? 'LUNAS' : 'DP';

    await booking.update({
      dp_amount: newDp,
      remaining_balance: newRemaining,
      payment_status: newStatus,
      booking_status: booking.booking_status === 'PENDING' ? 'CONFIRMED' : booking.booking_status
    });

    if (req.body.record_cashflow !== false) {
      await CashFlow.create({
        transaction_date: paymentDate,
        type: 'MASUK',
        category: 'Pembayaran Booking',
        amount,
        description: `Pembayaran ${booking.booking_code} (${booking.customer?.customer_name || 'Tamu'}) - ${note}`,
        booking_id: booking.id,
        created_by: req.user.id
      });
    }

    await logActivity({
      user: req.user,
      action: 'PAYMENT',
      module: 'bookings',
      target: booking.booking_code,
      details: `Mencatat pembayaran Rp ${amount.toLocaleString('id-ID')} via ${paymentMethod} (Status: ${newStatus})`
    });

    res.status(201).json({
      success: true,
      data: { payment, booking }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ========================
// PROMO CODES
// ========================

router.get('/promos', authenticateToken, checkPermission('packages', 'view'), async (req, res) => {
  try {
    const promos = await PromoCode.findAll({ order: [['id', 'DESC']] });
    res.json({ success: true, data: promos });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/promos', authenticateToken, checkPermission('packages', 'add'), async (req, res) => {
  try {
    const code = (req.body.code || '').trim().toUpperCase();
    if (!code) return res.status(400).json({ success: false, message: 'Kode promo wajib diisi.' });

    const existingPromo = await PromoCode.findOne({ where: { code }, paranoid: false });
    if (existingPromo) {
      return res.status(400).json({
        success: false,
        message: existingPromo.deleted_at
          ? `Kode promo "${code}" ada di Trash (soft-delete). Silakan restore terlebih dahulu.`
          : `Kode promo "${code}" sudah digunakan.`
      });
    }

    const promo = await PromoCode.create({
      ...req.body,
      code
    });
    await logActivity({
      user: req.user,
      action: 'CREATE',
      module: 'promos',
      target: promo.code,
      details: `Membuat promo ${promo.code} (${promo.discount_type}: ${promo.discount_value})`
    });
    res.status(201).json({ success: true, data: promo });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.put('/promos/:id', authenticateToken, checkPermission('packages', 'edit'), async (req, res) => {
  try {
    const promo = await PromoCode.findByPk(req.params.id);
    if (!promo) return res.status(404).json({ success: false, message: 'Promo tidak ditemukan.' });
    const payload = { ...req.body };
    if (payload.code) payload.code = payload.code.trim().toUpperCase();
    await promo.update(payload);
    await logActivity({
      user: req.user,
      action: 'UPDATE',
      module: 'promos',
      target: promo.code,
      details: `Memperbarui promo ${promo.code}`
    });
    res.json({ success: true, data: promo });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/promos/:id', authenticateToken, checkPermission('packages', 'delete'), async (req, res) => {
  try {
    const promo = await PromoCode.findByPk(req.params.id);
    if (!promo) return res.status(404).json({ success: false, message: 'Promo tidak ditemukan.' });
    const code = promo.code;
    await promo.destroy();
    await logActivity({
      user: req.user,
      action: 'DELETE',
      module: 'promos',
      target: code,
      details: `Menghapus promo ${code}`
    });
    res.json({ success: true, message: 'Promo dihapus.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/promos/validate', authenticateToken, async (req, res) => {
  try {
    const code = (req.body.code || '').trim().toUpperCase();
    const pax = Number(req.body.pax) || 1;
    const baseAmount = parseFloat(req.body.baseAmount) || 0;

    const promo = await PromoCode.findOne({ where: { code, is_active: true } });
    if (!promo) {
      return res.status(404).json({ success: false, message: 'Kode promo tidak ditemukan atau tidak aktif.' });
    }
    if (promo.valid_until && new Date(promo.valid_until) < new Date(new Date().toISOString().slice(0, 10))) {
      return res.status(400).json({ success: false, message: 'Kode promo sudah kedaluwarsa.' });
    }
    if (promo.max_uses && promo.used_count >= promo.max_uses) {
      return res.status(400).json({ success: false, message: 'Kuota penggunaan promo sudah habis.' });
    }
    if (pax < promo.min_pax) {
      return res.status(400).json({ success: false, message: `Minimal ${promo.min_pax} peserta untuk promo ini.` });
    }

    const val = parseFloat(promo.discount_value) || 0;
    const discountAmount = promo.discount_type === 'PERCENT'
      ? Math.round((baseAmount * val) / 100)
      : Math.min(baseAmount, val);

    res.json({
      success: true,
      data: { promo, discountAmount }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ========================
// ACTIVITY LOGS (AUDIT TRAIL)
// ========================

router.get('/activity-logs', authenticateToken, async (req, res) => {
  try {
    const limit = Math.min(100, Number(req.query.limit) || 50);
    const logs = await ActivityLog.findAll({
      limit,
      order: [['id', 'DESC']]
    });
    res.json({ success: true, data: logs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ========================
// PUBLIC & ADMIN CMS: TESTIMONIALS & FAQS
// ========================

router.get('/public/cms', async (req, res) => {
  try {
    const [testimonials, faqs] = await Promise.all([
      Testimonial.findAll({ where: { is_published: true }, order: [['id', 'DESC']] }),
      Faq.findAll({ where: { is_published: true }, order: [['sort_order', 'ASC'], ['id', 'ASC']] })
    ]);
    res.json({ success: true, data: { testimonials, faqs } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/cms/testimonials', authenticateToken, checkPermission('packages', 'view'), async (req, res) => {
  try {
    const items = await Testimonial.findAll({ order: [['id', 'DESC']] });
    res.json({ success: true, data: items });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/cms/testimonials', authenticateToken, checkPermission('packages', 'add'), async (req, res) => {
  try {
    const item = await Testimonial.create(req.body);
    await logActivity({ user: req.user, action: 'CREATE', module: 'cms', target: item.name, details: 'Menambah testimoni baru' });
    res.status(201).json({ success: true, data: item });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.put('/cms/testimonials/:id', authenticateToken, checkPermission('packages', 'edit'), async (req, res) => {
  try {
    const item = await Testimonial.findByPk(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Testimoni tidak ditemukan.' });
    await item.update(req.body);
    res.json({ success: true, data: item });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/cms/testimonials/:id', authenticateToken, checkPermission('packages', 'delete'), async (req, res) => {
  try {
    const item = await Testimonial.findByPk(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Testimoni tidak ditemukan.' });
    await item.destroy();
    res.json({ success: true, message: 'Testimoni dihapus.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/cms/faqs', authenticateToken, checkPermission('packages', 'view'), async (req, res) => {
  try {
    const items = await Faq.findAll({ order: [['sort_order', 'ASC'], ['id', 'ASC']] });
    res.json({ success: true, data: items });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/cms/faqs', authenticateToken, checkPermission('packages', 'add'), async (req, res) => {
  try {
    const item = await Faq.create(req.body);
    await logActivity({ user: req.user, action: 'CREATE', module: 'cms', target: item.question_id, details: 'Menambah FAQ baru' });
    res.status(201).json({ success: true, data: item });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.put('/cms/faqs/:id', authenticateToken, checkPermission('packages', 'edit'), async (req, res) => {
  try {
    const item = await Faq.findByPk(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'FAQ tidak ditemukan.' });
    await item.update(req.body);
    res.json({ success: true, data: item });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/cms/faqs/:id', authenticateToken, checkPermission('packages', 'delete'), async (req, res) => {
  try {
    const item = await Faq.findByPk(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'FAQ tidak ditemukan.' });
    await item.destroy();
    res.json({ success: true, message: 'FAQ dihapus.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;

