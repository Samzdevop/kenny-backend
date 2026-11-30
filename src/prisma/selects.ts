// src/prisma/selects.ts

export const userSelect = {
  id: true,
  fullName: true,
  email: true,
  phone: true,
  role: true,
  avatar: true,
  isVerified: true,
  isSuspended: true,
  isDeleted: true,
  deletedAt: true,
  deletedBy: true,
  deletionReason: true,
  isProfileComplete: true,
  lastLogin: true,
  googleId: true,
  createdAt: true,
  updatedAt: true,
  patientProfile: {
    select: {
      patientId: true,
      accessCode: true,
      dateOfBirth: true,
      gender: true,
      address: true,
      maritalStatus: true,
      bloodGroup: true,
      allergies: true,
      healthConditions: true,
      recentMedicalTests: true,
      medications: true,
      weight: true,
      height: true,
    },
  },
  medicalPersonnelProfile: {
    select: {
      hospitalName: true,
      dateOfIncorporation: true,
      facilityType: true,
      hospitalAddress: true,
      branches: true,
      workHours: true,
      licenseNumber: true,
      verificationStatus: true,
      verifiedAt: true,
    },
  },
} as const;









// export const userSelect = {
//     id: true,
//     fullName: true,
//     email: true,
//     phone: true,
//     role: true,
//     ninVerificationStatus: true,
//     isVerified: true,
//     avatar: true,
//     location: true,
//     isDeleted: true,      
//     deletedAt: true,        
//     deletionReason: true,  
//     createdAt: true,
//     updatedAt: true,
//     lastLogin: true,
//     googleId: true,
// }


