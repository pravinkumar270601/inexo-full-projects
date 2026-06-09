const bcrypt = require('bcrypt');
const env = require('../config/env');
const db = require('../models');
const { seedCatalogData } = require('./catalog.service');
const logger = require('../utils/logger');

async function seedDefaultRoles() {
  const roleNames = env.DEFAULT_ROLES.split(',').map((value) => value.trim()).filter(Boolean);

  for (const roleName of roleNames) {
    const existingRole = await db.Role.findOne({
      where: { roleName, delete_status: 0 },
    });

    if (!existingRole) {
      await db.Role.create({ roleName });
    }
  }
}

async function seedDefaultAuthData() {
  await seedDefaultRoles();

  if (!env.SEED_DEFAULT_ADMIN) {
    return;
  }

  const adminRole = await db.Role.findOne({
    where: { roleName: 'Admin', delete_status: 0 },
  });

  if (!adminRole) {
    logger.warn('Default Admin role was not found after role seed.');
    return;
  }

  const existingAdmin = await db.AuthUser.unscoped().findOne({
    where: { email: env.DEFAULT_ADMIN_EMAIL, delete_status: 0 },
  });

  if (existingAdmin) {
    return;
  }

  const password = await bcrypt.hash(env.DEFAULT_ADMIN_PASSWORD, 12);

  await db.AuthUser.create({
    name: env.DEFAULT_ADMIN_NAME,
    email: env.DEFAULT_ADMIN_EMAIL,
    phone: env.DEFAULT_ADMIN_PHONE,
    password,
    profileImage: null,
    role_id: adminRole.role_id,
    userRole: adminRole.roleName,
  });

  logger.info({ email: env.DEFAULT_ADMIN_EMAIL }, 'Seeded default Inexo admin');
}

module.exports = {
  seedCatalogData,
  seedDefaultAuthData,
};
