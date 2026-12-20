import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { prisma } from '../db.js';

export function signToken(payload) {
  return jwt.sign(payload, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
}

export async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ error: 'Token topilmadi' });
    const decoded = jwt.verify(token, config.jwtSecret);
    if (decoded.role === 'admin') {
      req.admin = decoded;
      return next();
    }
    const user = await prisma.user.findUnique({ where: { id: decoded.sub } });
    if (!user) return res.status(401).json({ error: 'Foydalanuvchi topilmadi' });
    if (user.isBlocked) return res.status(403).json({ error: 'Siz bloklangansiz' });
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: "Token yaroqsiz yoki muddati tugagan" });
  }
}

export function requireAdmin(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Token topilmadi' });
  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    if (decoded.role !== 'admin') throw new Error('not admin');
    req.admin = decoded;
    next();
  } catch {
    return res.status(403).json({ error: "Admin huquqi talab qilinadi" });
  }
}

export function requireServiceKey(req, res, next) {
  const key = req.headers['x-service-key'] || '';
  if (key !== config.serviceApiKey) {
    return res.status(403).json({ error: "Xizmatli kalit noto'g'ri" });
  }
  next();
}
