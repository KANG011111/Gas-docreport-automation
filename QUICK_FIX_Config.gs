// 在 getArchiveFolder 函數中，將第 147 行改為：
const folderSettings = settings.folders.find(f =>
  f.key && f.key.trim() === 'root_folder_id'
);

// 如果還是不行，改為更寬鬆的匹配：
const folderSettings = settings.folders.find(f =>
  f.key && f.key.toString().trim() === 'root_folder_id'
);

// 或者最強健的方式：
const folderSettings = settings.folders.find(f => {
  if (!f.key) return false;
  const keyValue = String(f.key).trim();
  return keyValue === 'root_folder_id';
});