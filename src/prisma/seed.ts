// prisma/seed.ts
import {
  PrismaClient,
  Role,
  Gender,
  MaritalStatus,
  BloodGroup,
  FacilityType,
  VerificationStatus,
  NotificationType,
} from '@prisma/client';
import { hash } from 'argon2';
import crypto from 'crypto';

const prisma = new PrismaClient();

/* ---------------------------------------------------------------- */
/* Helpers                                                          */
/* ---------------------------------------------------------------- */

const ACCESS_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const PASSWORD = 'Password123!';

const generateAccessCode = (length = 8): string => {
  const bytes = crypto.randomBytes(length);
  let code = '';
  for (let i = 0; i < length; i++) {
    code += ACCESS_CODE_CHARS[bytes[i] % ACCESS_CODE_CHARS.length];
  }
  return code;
};

const generatePatientId = (): string =>
  `PAT-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

const daysAgo = (n: number): Date => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
};

/* ---------------------------------------------------------------- */
/* Main                                                             */
/* ---------------------------------------------------------------- */

async function main() {
  console.log('🌱 Seeding database...');
  const hashedPassword = await hash(PASSWORD);

  /* ---------------- ADMIN ---------------- */
  const admin = await prisma.user.upsert({
    where: { email: 'admin@healthark.app' },
    update: {},
    create: {
      email: 'admin@healthark.app',
      password: hashedPassword,
      fullName: 'System Admin',
      phone: '+2348010000000',
      role: Role.ADMIN,
      isVerified: true,
      isProfileComplete: true,
    },
  });
  console.log(`✅ Admin: ${admin.email}`);

  /* ---------------- HOSPITALS ---------------- */
  const hospitalSeeds = [
    {
      name: 'Lagos General Hospital',
      address: '1 Broad Street, Lagos Island, Lagos',
      phone: '+2348011111111',
      email: 'info@lagosgeneral.ng',
      website: 'https://lagosgeneral.ng',
      facilityType: FacilityType.HOSPITAL,
    },
    {
      name: 'Reddington Hospital',
      address: '12 Bourdillon Road, Ikoyi, Lagos',
      phone: '+2348022222222',
      email: 'care@reddington.ng',
      facilityType: FacilityType.HOSPITAL,
    },
    {
      name: 'St. Nicholas Hospital',
      address: '57 Campbell Street, Lagos Island, Lagos',
      phone: '+2348033333333',
      email: 'hello@stnicholas.ng',
      facilityType: FacilityType.HOSPITAL,
    },
    {
      name: 'Evercare Diagnostics',
      address: '4 Ligali Ayorinde, Victoria Island, Lagos',
      phone: '+2348044444444',
      email: 'lab@evercare.ng',
      facilityType: FacilityType.DIAGNOSTIC_CENTER,
    },
    {
      name: 'HealthPlus Pharmacy',
      address: '23 Admiralty Way, Lekki Phase 1, Lagos',
      phone: '+2348055555555',
      email: 'rx@healthplus.ng',
      facilityType: FacilityType.PHARMACY,
    },
    {
      name: 'Duchess International Hospital',
      address: '6 Olusegun Aina Street, Ikeja, Lagos',
      phone: '+2348066666666',
      email: 'info@duchess.ng',
      facilityType: FacilityType.HOSPITAL,
    },
  ];

  const hospitals = [];
  for (const h of hospitalSeeds) {
    const existing = await prisma.hospital.findFirst({
      where: { name: h.name, address: h.address },
    });
    const hospital = existing ?? (await prisma.hospital.create({ data: h }));
    hospitals.push(hospital);
  }
  console.log(`✅ Hospitals: ${hospitals.length}`);

  /* ---------------- MEDICAL PERSONNEL ---------------- */
  const personnelSeeds = [
    {
      email: 'dr.okafor@lagosgeneral.ng',
      fullName: 'Dr. Chidi Okafor',
      phone: '+2348112223333',
      hospitalName: 'Lagos General Hospital',
      dateOfIncorporation: new Date('2001-03-12'),
      facilityType: FacilityType.HOSPITAL,
      hospitalAddress: '1 Broad Street, Lagos Island, Lagos',
      branches: ['Ikeja', 'Lekki'],
      workHours: {
        monday: '08:00-17:00',
        tuesday: '08:00-17:00',
        wednesday: '08:00-17:00',
        thursday: '08:00-17:00',
        friday: '08:00-17:00',
      },
      licenseNumber: 'MDCN-12345',
      verificationStatus: VerificationStatus.VERIFIED,
      specialty: 'General Medicine',
      bio: 'General practitioner with 20 years of experience in primary care and chronic disease management.',
      yearsOfExperience: 20,
      consultationFee: 5000,
    },
    {
      email: 'dr.adeyemi@reddington.ng',
      fullName: 'Dr. Fola Adeyemi',
      phone: '+2348112224444',
      hospitalName: 'Reddington Hospital',
      dateOfIncorporation: new Date('2005-07-22'),
      facilityType: FacilityType.HOSPITAL,
      hospitalAddress: '12 Bourdillon Road, Ikoyi, Lagos',
      branches: ['Ikoyi', 'VI'],
      workHours: {
        monday: '09:00-18:00',
        wednesday: '09:00-18:00',
        friday: '09:00-18:00',
      },
      licenseNumber: 'MDCN-67890',
      verificationStatus: VerificationStatus.VERIFIED,
      specialty: 'Cardiology',
      bio: 'Consultant cardiologist specialising in hypertension and heart failure.',
      yearsOfExperience: 15,
      consultationFee: 10000,
    },
    {
      email: 'dr.ibrahim@stnicholas.ng',
      fullName: 'Dr. Aisha Ibrahim',
      phone: '+2348112225555',
      hospitalName: 'St. Nicholas Hospital',
      dateOfIncorporation: new Date('2010-01-15'),
      facilityType: FacilityType.HOSPITAL,
      hospitalAddress: '57 Campbell Street, Lagos Island, Lagos',
      branches: ['Lagos Island'],
      workHours: {
        tuesday: '10:00-19:00',
        thursday: '10:00-19:00',
        saturday: '09:00-13:00',
      },
      licenseNumber: 'MDCN-11111',
      verificationStatus: VerificationStatus.PENDING, // waiting for admin approval
      specialty: 'Pediatrics',
      bio: 'Pediatrician with a focus on childhood asthma and allergies.',
      yearsOfExperience: 12,
      consultationFee: 7500,
    },
  ];

  for (const p of personnelSeeds) {
    const { email, ...profileData } = p;

    /* ---- 1. user ---- */
    const user = await prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        email,
        password: hashedPassword,
        fullName: p.fullName,
        phone: p.phone,
        role: Role.MEDICAL_PERSONNEL,
        isVerified: true,
        isProfileComplete: true,
      },
    });

    /* ---- 2. medical personnel profile ---- */
    await prisma.medicalPersonnelProfile.upsert({
      where: { userId: user.id },
      update: {},
      create: {
        userId: user.id,
        hospitalName: profileData.hospitalName,
        dateOfIncorporation: profileData.dateOfIncorporation,
        facilityType: profileData.facilityType,
        hospitalAddress: profileData.hospitalAddress,
        branches: profileData.branches,
        workHours: profileData.workHours,
        licenseNumber: profileData.licenseNumber,
        verificationStatus: profileData.verificationStatus,
        verifiedAt:
          profileData.verificationStatus === VerificationStatus.VERIFIED
            ? new Date()
            : null,
        verifiedBy:
          profileData.verificationStatus === VerificationStatus.VERIFIED
            ? admin.id
            : null,
        specialty: profileData.specialty,
        bio: profileData.bio,
        yearsOfExperience: profileData.yearsOfExperience,
        consultationFee: profileData.consultationFee,
      },
    });

    /* ---- 3. availability slots: next 7 days × 3 sessions/day ---- */
    const baseDate = new Date();
    baseDate.setDate(baseDate.getDate() + 1); // start tomorrow
    baseDate.setHours(0, 0, 0, 0);

    const slotTimes: Array<[number, number]> = [
      [9, 10],   // 09:00 – 10:00
      [11, 12],  // 11:00 – 12:00
      [15, 16],  // 15:00 – 16:00
    ];

    const slotsData: Array<{
      medicalPersonnelId: string;
      startTime: Date;
      endTime: Date;
    }> = [];

    for (let d = 0; d < 7; d++) {
      for (const [sh, eh] of slotTimes) {
        const start = new Date(baseDate);
        start.setDate(start.getDate() + d);
        start.setHours(sh, 0, 0, 0);

        const end = new Date(start);
        end.setHours(eh, 0, 0, 0);

        slotsData.push({
          medicalPersonnelId: user.id,
          startTime: start,
          endTime: end,
        });
      }
    }

    const slotResult = await prisma.availabilitySlot.createMany({
      data: slotsData,
      skipDuplicates: true,
    });

    console.log(
      `✅ Medical personnel: ${email} (${profileData.verificationStatus}) — ${slotResult.count} new slot(s)`,
    );
  }

  /* ---------------- PATIENTS ---------------- */
  const patientSeeds = [
    {
      email: 'jane.doe@example.com',
      fullName: 'Jane Doe',
      phone: '+2348123450001',
      dateOfBirth: new Date('1990-05-14'),
      gender: Gender.FEMALE,
      address: '12 Allen Avenue, Ikeja, Lagos',
      maritalStatus: MaritalStatus.SINGLE,
      bloodGroup: BloodGroup.O_POSITIVE,
      allergies: ['Penicillin', 'Peanuts'],
      healthConditions: ['Mild asthma'],
      recentMedicalTests: ['CBC', 'Lipid panel'],
      medications: ['Ventolin inhaler (as needed)'],
      weight: 62,
      height: 168,
    },
    {
      email: 'john.smith@example.com',
      fullName: 'John Smith',
      phone: '+2348123450002',
      dateOfBirth: new Date('1985-11-02'),
      gender: Gender.MALE,
      address: '4 Admiralty Way, Lekki Phase 1, Lagos',
      maritalStatus: MaritalStatus.MARRIED,
      bloodGroup: BloodGroup.A_POSITIVE,
      allergies: [],
      healthConditions: ['Hypertension'],
      recentMedicalTests: ['ECG', 'Fasting blood sugar'],
      medications: ['Amlodipine 5mg daily'],
      weight: 82,
      height: 178,
    },
    {
      email: 'amara.eze@example.com',
      fullName: 'Amara Eze',
      phone: '+2348123450003',
      dateOfBirth: new Date('1997-02-19'),
      gender: Gender.FEMALE,
      address: '18 Bourdillon Road, Ikoyi, Lagos',
      maritalStatus: MaritalStatus.SINGLE,
      bloodGroup: BloodGroup.B_POSITIVE,
      allergies: ['Sulfa drugs'],
      healthConditions: [],
      recentMedicalTests: ['Full body checkup'],
      medications: [],
      weight: 55,
      height: 160,
    },
    {
      email: 'tunde.balogun@example.com',
      fullName: 'Tunde Balogun',
      phone: '+2348123450004',
      dateOfBirth: new Date('1978-08-30'),
      gender: Gender.MALE,
      address: '9 Campbell Street, Lagos Island, Lagos',
      maritalStatus: MaritalStatus.DIVORCED,
      bloodGroup: BloodGroup.AB_NEGATIVE,
      allergies: [],
      healthConditions: ['Type 2 Diabetes'],
      recentMedicalTests: ['HbA1c', 'Kidney function'],
      medications: ['Metformin 500mg twice daily'],
      weight: 90,
      height: 175,
    },
  ];

  for (const p of patientSeeds) {
    const { email, ...patientData } = p;

    const user = await prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        email,
        password: hashedPassword,
        fullName: p.fullName,
        phone: p.phone,
        role: Role.USER,
        isVerified: true,
        isProfileComplete: true,
      },
    });

    const profile = await prisma.patientProfile.upsert({
      where: { userId: user.id },
      update: {},
      create: {
        userId: user.id,
        patientId: generatePatientId(),
        accessCode: generateAccessCode(),
        dateOfBirth: patientData.dateOfBirth,
        gender: patientData.gender,
        address: patientData.address,
        maritalStatus: patientData.maritalStatus,
        bloodGroup: patientData.bloodGroup,
        allergies: patientData.allergies,
        healthConditions: patientData.healthConditions,
        recentMedicalTests: patientData.recentMedicalTests,
        medications: patientData.medications,
        weight: patientData.weight,
        height: patientData.height,
      },
    });

    console.log(
      `✅ Patient: ${email}  →  ID=${profile.patientId}  code=${profile.accessCode}`,
    );

    /* ---- medical records ---- */
    // wipe first so re-runs don't duplicate
    await prisma.medicalRecord.deleteMany({ where: { patientId: user.id } });
    await prisma.medicalRecord.createMany({
      data: [
        {
          patientId: user.id,
          title: 'Annual physical exam',
          description: 'Routine checkup, no abnormalities found.',
          recordType: 'diagnosis',
          recordDate: daysAgo(120),
          doctorName: 'Dr. Chidi Okafor',
          hospitalId: hospitals[0].id,
        },
        {
          patientId: user.id,
          title: 'Complete Blood Count (CBC)',
          description: 'All values within normal ranges.',
          recordType: 'lab_result',
          recordDate: daysAgo(60),
          doctorName: 'Dr. Fola Adeyemi',
          hospitalId: hospitals[3].id,
        },
        {
          patientId: user.id,
          title: 'Prescription — Amoxicillin',
          description: '500mg three times a day for 7 days.',
          recordType: 'prescription',
          recordDate: daysAgo(20),
          doctorName: 'Dr. Aisha Ibrahim',
          hospitalId: hospitals[2].id,
        },
      ],
    });

    /* ---- vitals ---- */
    await prisma.vitalRecord.deleteMany({ where: { patientId: user.id } });
    const vitals = Array.from({ length: 7 }).map((_, i) => ({
      patientId: user.id,
      bloodPressure: `${115 + i}/${75 + i}`,
      heartRate: 68 + i,
      temperature: 36.5 + i * 0.05,
      respiratoryRate: 16,
      oxygenSaturation: 98,
      weight: (patientData.weight ?? 70) + (i - 3) * 0.3,
      height: patientData.height,
      bloodSugar: 95 + i,
      recordedAt: daysAgo(i * 4),
    }));
    await prisma.vitalRecord.createMany({ data: vitals });

    /* ---- hospital visits ---- */
    await prisma.hospitalVisit.deleteMany({ where: { patientId: user.id } });
    await prisma.hospitalVisit.createMany({
      data: [
        {
          patientId: user.id,
          hospitalId: hospitals[0].id,
          visitDate: daysAgo(120),
          reason: 'Annual checkup',
          doctorName: 'Dr. Chidi Okafor',
          notes: 'Patient in good health.',
        },
        {
          patientId: user.id,
          hospitalId: hospitals[1].id,
          visitDate: daysAgo(45),
          reason: 'Persistent cough',
          doctorName: 'Dr. Fola Adeyemi',
          notes: 'Prescribed antibiotics; follow-up in 2 weeks.',
        },
      ],
    });

    /* ---- welcome notification ---- */
    await prisma.notification.deleteMany({
      where: { userId: user.id, type: NotificationType.ACCOUNT_VERIFIED },
    });
    await prisma.notification.create({
      data: {
        userId: user.id,
        type: NotificationType.ACCOUNT_VERIFIED,
        title: 'Welcome to HealthArk',
        message:
          'Your account has been verified. You can now manage your medical records and book consultations.',
      },
    });
  }

  /* ---------------- SUMMARY ---------------- */
  const counts = {
    users: await prisma.user.count(),
    patients: await prisma.patientProfile.count(),
    medicalPersonnel: await prisma.medicalPersonnelProfile.count(),
    hospitals: await prisma.hospital.count(),
    medicalRecords: await prisma.medicalRecord.count(),
    vitals: await prisma.vitalRecord.count(),
    hospitalVisits: await prisma.hospitalVisit.count(),
    availabilitySlots: await prisma.availabilitySlot.count(),
  };

  console.log('\n📊 Seed summary:');
  console.table(counts);
  console.log('\n🔑 All seeded accounts share the password:', PASSWORD);
  console.log('   Admin:     admin@healthark.app');
  console.log('   Doctor:    dr.okafor@lagosgeneral.ng   (VERIFIED — General Medicine)');
  console.log('   Doctor:    dr.adeyemi@reddington.ng    (VERIFIED — Cardiology)');
  console.log('   Doctor:    dr.ibrahim@stnicholas.ng    (PENDING — access will be denied)');
  console.log('   Patient:   jane.doe@example.com        (see console for patientId + accessCode)');
  console.log('   Patient:   john.smith@example.com');
  console.log('   Patient:   amara.eze@example.com');
  console.log('   Patient:   tunde.balogun@example.com');
  console.log('\n Each verified doctor has 21 availability slots (next 7 days × 3/day).');
  console.log('✅ Seed complete.\n');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });