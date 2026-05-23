const fs = require('fs');
const path = require('path');

function timestamp() {
  const date = new Date();
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
}

function backupDatabase(dbPath, targetDirectory) {
  const fileName = `kasir-backup-${timestamp()}.db`;
  const targetPath = path.join(targetDirectory, fileName);
  fs.copyFileSync(dbPath, targetPath);
  return targetPath;
}

function restoreDatabase(backupPath, dbPath) {
  fs.copyFileSync(backupPath, dbPath);
  return dbPath;
}

module.exports = {
  backupDatabase,
  restoreDatabase
};
