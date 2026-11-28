import crypto from 'crypto';
import prisma from '../prisma';

const ACCESS_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // omit confusing chars

export const generatePatientId = (): string => {
  const random = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `PAT-${random}`;
};

export const generateAccessCode = (length = 8): string => {
  const bytes = crypto.randomBytes(length);
  let code = '';
  for (let i = 0; i < length; i++) {
    code += ACCESS_CODE_CHARS[bytes[i] % ACCESS_CODE_CHARS.length];
  }
  return code;
};


export const generateUniquePatientCredentials = async (): Promise<{
  patientId: string;
  accessCode: string;
}> => {
  for (let attempt = 0; attempt < 10; attempt++) {
    const patientId = generatePatientId();
    const accessCode = generateAccessCode();

    const [idExists, codeExists] = await Promise.all([
      prisma.patientProfile.findUnique({ where: { patientId } }),
      prisma.patientProfile.findUnique({ where: { accessCode } }),
    ]);

    if (!idExists && !codeExists) {
      return { patientId, accessCode };
    }
  }
  throw new Error('Failed to generate unique patient credentials');
};