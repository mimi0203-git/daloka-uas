const {
  sequelize,
  Role,
  User,
  TourPackage,
  Schedule,
  Guide,
  Customer,
  Booking,
  CashFlow,
  AppSetting
} = require('../models');

async function seed() {
  try {
    await sequelize.authenticate();
    console.log('🔄 Connecting to database for seeding...');

    // Synchronize schema
    await sequelize.sync({ alter: true });
    console.log('✅ Tables synchronized.');

    // 1. Roles
    const defaultRoles = [
      {
        name: 'MASTER_ADMIN',
        description: 'Akses penuh ke seluruh modul sistem operasional Daloka.',
        permissions: {
          packages: { view: true, add: true, edit: true, delete: true, report: true },
          schedules: { view: true, add: true, edit: true, delete: true, report: true },
          guides: { view: true, add: true, edit: true, delete: true, report: true },
          customers: { view: true, add: true, edit: true, delete: true, report: true },
          bookings: { view: true, add: true, edit: true, delete: true, report: true },
          invoices: { view: true, add: true, edit: true, delete: true, report: true },
          cash_flows: { view: true, add: true, edit: true, delete: true, report: true },
          users_roles: { view: true, add: true, edit: true, delete: true, report: true }
        }
      },
      {
        name: 'ADMIN_OPERASIONAL',
        description: 'Pengelolaan operasional trip harian, jadwal, dan koordinasi tour guide.',
        permissions: {
          packages: { view: true, add: true, edit: true, delete: false, report: true },
          schedules: { view: true, add: true, edit: true, delete: true, report: true },
          guides: { view: true, add: true, edit: true, delete: false, report: true },
          customers: { view: true, add: true, edit: true, delete: false, report: true },
          bookings: { view: true, add: true, edit: true, delete: false, report: true },
          invoices: { view: true, add: true, edit: true, delete: false, report: true },
          cash_flows: { view: true, add: true, edit: false, delete: false, report: true },
          users_roles: { view: true, add: false, edit: false, delete: false, report: false }
        }
      },
      {
        name: 'KASIR',
        description: 'Pengelolaan kas masuk/keluar, penerimaan DP/pelunasan, dan cetak invoice.',
        permissions: {
          packages: { view: true, add: false, edit: false, delete: false, report: false },
          schedules: { view: true, add: false, edit: false, delete: false, report: false },
          guides: { view: true, add: false, edit: false, delete: false, report: false },
          customers: { view: true, add: true, edit: true, delete: false, report: true },
          bookings: { view: true, add: true, edit: true, delete: false, report: true },
          invoices: { view: true, add: true, edit: true, delete: false, report: true },
          cash_flows: { view: true, add: true, edit: true, delete: false, report: true },
          users_roles: { view: false, add: false, edit: false, delete: false, report: false }
        }
      },
      {
        name: 'PEMANDU',
        description: 'Pemandu lapangan dengan hak akses pantau jadwal & manifes peserta.',
        permissions: {
          packages: { view: true, add: false, edit: false, delete: false, report: false },
          schedules: { view: true, add: false, edit: false, delete: false, report: false },
          guides: { view: true, add: false, edit: false, delete: false, report: false },
          customers: { view: true, add: false, edit: false, delete: false, report: false },
          bookings: { view: true, add: false, edit: false, delete: false, report: false },
          invoices: { view: false, add: false, edit: false, delete: false, report: false },
          cash_flows: { view: false, add: false, edit: false, delete: false, report: false },
          users_roles: { view: false, add: false, edit: false, delete: false, report: false }
        }
      }
    ];

    const rolesMap = {};
    for (const r of defaultRoles) {
      let [roleInstance] = await Role.findOrCreate({
        where: { name: r.name },
        defaults: r
      });
      // Ensure permissions updated
      await roleInstance.update({ permissions: r.permissions, description: r.description });
      rolesMap[r.name] = roleInstance;
    }
    console.log('✅ Roles seeded.');

    // 2. Users (including Emel and Marcela both sharing PEMANDU role!)
    const users = [
      {
        name: 'Master Admin Daloka',
        username: 'admin',
        password: 'admin123',
        role_id: rolesMap['MASTER_ADMIN'].id,
        is_active: true
      },
      {
        name: 'Fajar Operasional',
        username: 'operasional',
        password: 'op123',
        role_id: rolesMap['ADMIN_OPERASIONAL'].id,
        is_active: true
      },
      {
        name: 'Dian Kasir',
        username: 'kasir_dian',
        password: 'kasir123',
        role_id: rolesMap['KASIR'].id,
        is_active: true
      },
      {
        name: 'Emel (Tour Guide)',
        username: 'emel',
        password: 'pemandu123',
        role_id: rolesMap['PEMANDU'].id,
        is_active: true
      },
      {
        name: 'Marcela (Tour Guide)',
        username: 'marcela',
        password: 'pemandu123',
        role_id: rolesMap['PEMANDU'].id,
        is_active: true
      }
    ];

    for (const u of users) {
      const existing = await User.findOne({ where: { username: u.username } });
      if (!existing) {
        await User.create(u);
      } else {
        await existing.update({
          name: u.name,
          role_id: u.role_id,
          is_active: u.is_active
        });
      }
    }
    console.log('✅ Users seeded (including Emel & Marcela sharing PEMANDU role).');

    // 3. App Settings (CMS for Public front page & invoices)
    const { DEFAULT_WHATSAPP_NUMBER } = require('../config/constants');
    let setting = await AppSetting.findOne();
    if (!setting) {
      await AppSetting.create({
        company_name: 'Daloka Travel Agent',
        whatsapp_number: DEFAULT_WHATSAPP_NUMBER,
        company_address: 'Jl. Pariwisata Bahari No. 88, Denpasar - Bali & Malang Raya',
        company_email: 'info@dalokatravel.id',
        invoice_footer: 'Syarat & Ketentuan: Pembatalan H-3 uang muka hangus. Keterlambatan saat penjemputan bukan tanggung jawab pengelola trip.'
      });
    } else {
      await setting.update({
        company_name: 'Daloka Travel Agent',
        whatsapp_number: DEFAULT_WHATSAPP_NUMBER,
        company_address: 'Jl. Pariwisata Bahari No. 88, Denpasar - Bali & Malang Raya',
        company_email: 'info@dalokatravel.id',
        invoice_footer: 'Syarat & Ketentuan: Pembatalan H-3 uang muka hangus. Keterlambatan saat penjemputan bukan tanggung jawab pengelola trip.'
      });
    }
    console.log('✅ App Setting seeded.');

    // 4. Tour Packages (Ref: open-trip.id aesthetic)
    const packagesData = [
      {
        package_name: 'Open Trip Bromo Sunrise & Savana Safari',
        price: 450000.00,
        description: 'Saksikan keajaiban Golden Sunrise di atas lautan awan Bromo, dilanjutkan penjelajahan Kawah Aktif dengan Jeep 4x4, Pasir Berbisik, dan padang Savana Teletubbies yang hijau menyegarkan.',
        visit_list: 'Penanjakan 1 Bromo (Spot Golden Sunrise), Kawah Bromo & Pura Luhur Poten, Pasir Berbisik (Whispering Sand), Savana Bromo & Bukit Teletubbies',
        image_url: 'https://images.unsplash.com/photo-1588668214407-6ea9a6d8c272?auto=format&fit=crop&w=1200&q=80',
        is_published: true
      },
      {
        package_name: 'Sailing Komodo Island & Padar Adventure 3D2N',
        price: 2850000.00,
        description: 'Petualangan berlayar eksklusif di perairan Flores! Trekking ke puncak Pulau Padar untuk panorama 3 teluk legendaris, bersantai di pasir merah muda Pink Beach, dan snorkeling bersama Manta Ray.',
        visit_list: 'Pulau Padar (Iconic Viewpoint), Pink Beach, Pulau Komodo (Trekking Dragon), Taka Makassar, Manta Point Snorkeling, Pulau Kanawa',
        image_url: 'https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?auto=format&fit=crop&w=1200&q=80',
        is_published: true
      },
      {
        package_name: 'Karimunjawa Tropical Island Hopping 3D2N',
        price: 1150000.00,
        description: 'Jelajahi keasrian pulau-pulau tropis Karimunjawa dengan kejernihan air laut kristal, terumbu karang beraneka warna, uji nyali di penangkaran hiu, dan panorama sunset terbaik di Pantai Gelam.',
        visit_list: 'Pulau Menjangan Kecil (Snorkeling Nemo), Penangkaran Hiu Menjangan Besar, Pulau Geleang, Pantai Tanjung Gelam Sunset, Bukit Love Karimunjawa',
        image_url: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=1200&q=80',
        is_published: true
      },
      {
        package_name: 'Nusa Penida Exotic West & East Escape',
        price: 650000.00,
        description: 'Eksplorasi mahakarya alam pulau dewata dari tebing T-Rex Kelingking Beach yang spektakuler, terowongan karang Broken Beach, hingga birunya air laut Diamond Beach yang eksotis.',
        visit_list: 'Kelingking T-Rex Cliff, Broken Beach (Pasih Uug), Angel\'s Billabong, Diamond Beach, Atuh Beach, Rumah Pohon Tree House',
        image_url: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1200&q=80',
        is_published: true
      },
      {
        package_name: 'Derawan & Maratua Paradise 4D3N',
        price: 3250000.00,
        description: 'Surga diving Kalimantan Timur! Berenang bersama ubur-ubur tanpa sengat di Danau Purba Kakaban, berenang dekat Whale Shark raksasa di Talisayan, dan menginap di resort atas air Maratua.',
        visit_list: 'Danau Ubur-ubur Kakaban (Stingless Jellyfish), Sangalaki Manta Point, Maratua Island Resort, Goa Halo Tabung, Whale Shark Talisayan',
        image_url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80',
        is_published: true
      },
      {
        package_name: 'Dieng Plateau Golden Sunrise & Telaga Warna',
        price: 550000.00,
        description: 'Rasakan sejuknya negeri di atas awan Dieng, pesona golden sunrise Gunung Prau/Sikunir, Telaga Warna berkilauan, aktivitas kawah belerang Sikidang, dan candi bersejarah abad ke-7.',
        visit_list: 'Bukit Sikunir (Golden Sunrise), Telaga Warna & Telaga Pengilon, Kawah Sikidang, Kompleks Candi Arjuna, Batu Ratapan Angin',
        image_url: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80',
        is_published: true
      }
    ];

    const packageInstances = [];
    for (const p of packagesData) {
      let [pkg] = await TourPackage.findOrCreate({
        where: { package_name: p.package_name },
        defaults: p
      });
      await pkg.update(p);
      packageInstances.push(pkg);
    }
    console.log('✅ Tour Packages seeded.');

    // 5. Tour Guides
    const guidesData = [
      { guide_name: 'Emel Syahputra', phone: '081234567801', status: 'AVAILABLE' },
      { guide_name: 'Marcela Kartika', phone: '081234567802', status: 'AVAILABLE' },
      { guide_name: 'Bagus Pratama', phone: '081234567803', status: 'AVAILABLE' },
      { guide_name: 'Rian Santoso', phone: '081234567804', status: 'AVAILABLE' }
    ];

    const guideInstances = [];
    for (const g of guidesData) {
      let [guide] = await Guide.findOrCreate({
        where: { phone: g.phone },
        defaults: g
      });
      await guide.update(g);
      guideInstances.push(guide);
    }
    console.log('✅ Tour Guides seeded.');

    // 6. Schedules (Multiple upcoming READY dates across packages)
    const today = new Date();
    const addDays = (d, n) => {
      const result = new Date(d);
      result.setDate(result.getDate() + n);
      return result.toISOString().slice(0, 10);
    };

    const schedulesData = [
      // Bromo
      {
        package_id: packageInstances[0].id,
        schedule_date: addDays(today, 2),
        start_time: '00:30:00',
        end_time: '14:00:00',
        quota: 15,
        booked_quota: 5,
        status: 'READY'
      },
      {
        package_id: packageInstances[0].id,
        schedule_date: addDays(today, 5),
        start_time: '00:30:00',
        end_time: '14:00:00',
        quota: 15,
        booked_quota: 2,
        status: 'READY'
      },
      // Komodo
      {
        package_id: packageInstances[1].id,
        schedule_date: addDays(today, 4),
        start_time: '08:00:00',
        end_time: '17:00:00',
        quota: 12,
        booked_quota: 6,
        status: 'READY'
      },
      {
        package_id: packageInstances[1].id,
        schedule_date: addDays(today, 11),
        start_time: '08:00:00',
        end_time: '17:00:00',
        quota: 12,
        booked_quota: 0,
        status: 'READY'
      },
      // Karimunjawa
      {
        package_id: packageInstances[2].id,
        schedule_date: addDays(today, 3),
        start_time: '07:00:00',
        end_time: '16:00:00',
        quota: 20,
        booked_quota: 8,
        status: 'READY'
      },
      // Nusa Penida
      {
        package_id: packageInstances[3].id,
        schedule_date: addDays(today, 1),
        start_time: '06:30:00',
        end_time: '17:30:00',
        quota: 15,
        booked_quota: 4,
        status: 'READY'
      },
      {
        package_id: packageInstances[3].id,
        schedule_date: addDays(today, 6),
        start_time: '06:30:00',
        end_time: '17:30:00',
        quota: 15,
        booked_quota: 0,
        status: 'READY'
      },
      // Derawan
      {
        package_id: packageInstances[4].id,
        schedule_date: addDays(today, 8),
        start_time: '09:00:00',
        end_time: '18:00:00',
        quota: 10,
        booked_quota: 3,
        status: 'READY'
      },
      // Dieng
      {
        package_id: packageInstances[5].id,
        schedule_date: addDays(today, 3),
        start_time: '23:00:00',
        end_time: '15:00:00',
        quota: 15,
        booked_quota: 7,
        status: 'READY'
      }
    ];

    const scheduleInstances = [];
    for (const s of schedulesData) {
      let [sched] = await Schedule.findOrCreate({
        where: {
          package_id: s.package_id,
          schedule_date: s.schedule_date
        },
        defaults: s
      });
      await sched.update(s);
      scheduleInstances.push(sched);
    }
    console.log('✅ Schedules seeded.');

    // 7. Customers
    const customersData = [
      { customer_name: 'Andi Wijaya', whatsapp_number: '6281298765432' },
      { customer_name: 'Siti Nurhaliza', whatsapp_number: '6281345678910' },
      { customer_name: 'Budi Santoso', whatsapp_number: '6282198765432' }
    ];

    const customerInstances = [];
    for (const c of customersData) {
      let [cust] = await Customer.findOrCreate({
        where: { whatsapp_number: c.whatsapp_number },
        defaults: c
      });
      await cust.update(c);
      customerInstances.push(cust);
    }
    console.log('✅ Customers seeded.');

    // 8. Initial Bookings & CashFlows to test Invoice, Field Cost & Ledger
    const bookingCheck = await Booking.count();
    if (bookingCheck === 0) {
      // Booking 1: Andi Wijaya - Bromo Sunrise
      const b1 = await Booking.create({
        booking_code: 'DLK-20261112-1001',
        booking_date: new Date(),
        participant_count: 2,
        total_cost: 950000.00, // 450,000 * 2 + 50,000
        dp_amount: 500000.00,
        additional_cost: 50000.00,
        additional_cost_note: 'Sewa jaket hangat & sarung tangan di rest area Bromo',
        remaining_balance: 450000.00,
        payment_method: 'Transfer Bank',
        payment_status: 'DP',
        booking_status: 'CONFIRMED',
        customer_id: customerInstances[0].id,
        package_id: packageInstances[0].id,
        schedule_id: scheduleInstances[0].id,
        guide_id: guideInstances[0].id // Assigned to Emel
      });

      await CashFlow.create({
        type: 'MASUK',
        amount: 500000.00,
        description: `DP Booking ${b1.booking_code} - Andi Wijaya (Bromo Sunrise) via BCA`,
        transaction_date: new Date(),
        booking_id: b1.id,
        created_by: 1
      });

      // Booking 2: Siti Nurhaliza - Nusa Penida (LUNAS)
      const b2 = await Booking.create({
        booking_code: 'DLK-20261112-1002',
        booking_date: new Date(),
        participant_count: 2,
        total_cost: 1400000.00, // 650,000 * 2 + 100,000
        dp_amount: 1400000.00,
        additional_cost: 100000.00,
        additional_cost_note: 'Spot photo tree house & tiket drone retribusi pemda',
        remaining_balance: 0.00,
        payment_method: 'QRIS',
        payment_status: 'LUNAS',
        booking_status: 'CONFIRMED',
        customer_id: customerInstances[1].id,
        package_id: packageInstances[3].id,
        schedule_id: scheduleInstances[5].id,
        guide_id: guideInstances[1].id // Assigned to Marcela
      });

      await CashFlow.create({
        type: 'MASUK',
        amount: 1400000.00,
        description: `Pelunasan Penuh Booking ${b2.booking_code} - Siti Nurhaliza (Nusa Penida) via QRIS`,
        transaction_date: new Date(),
        booking_id: b2.id,
        created_by: 1
      });

      // An operational expense record (KELUAR)
      await CashFlow.create({
        type: 'KELUAR',
        amount: 600000.00,
        description: 'Biaya BBM & Sewa Jeep Lapangan Bromo Trip 14 Nov',
        transaction_date: new Date(),
        created_by: 1
      });

      console.log('✅ Initial Bookings and Cash Flows seeded.');
    }

    console.log('🎉 Seeding completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding error:', error);
    process.exit(1);
  }
}

seed();

