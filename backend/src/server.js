const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const initSqlJs = require('sql.js');
const { v4: uuidv4 } = require('uuid');
const multer = require('multer');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const uploadsDir = path.join(__dirname, '../uploads');
const dbDir = path.join(__dirname, '../data');

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const filename = `${uuidv4()}${ext}`;
    cb(null, filename);
  }
});

const upload = multer({
  storage: storage,
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['.mp4', '.mov', '.avi', '.webm'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('不支持的视频格式'), false);
    }
  }
});

let db;

async function initDatabase() {
  const SQL = await initSqlJs();
  const dbPath = path.join(dbDir, 'dance-reviewer.db');
  
  if (fs.existsSync(dbPath)) {
    const fileBuffer = fs.readFileSync(dbPath);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }
  
  db.run(`
    CREATE TABLE IF NOT EXISTS videos (
      id TEXT PRIMARY KEY,
      filename TEXT NOT NULL,
      original_name TEXT NOT NULL,
      file_path TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
  
  db.run(`
    CREATE TABLE IF NOT EXISTS notes (
      id TEXT PRIMARY KEY,
      video_id TEXT NOT NULL,
      timestamp REAL NOT NULL,
      content TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (video_id) REFERENCES videos(id)
    )
  `);
  
  saveDatabase();
}

function saveDatabase() {
  const data = db.export();
  const buffer = Buffer.from(data);
  const dbPath = path.join(dbDir, 'dance-reviewer.db');
  fs.writeFileSync(dbPath, buffer);
}

app.get('/api/videos', (req, res) => {
  try {
    const result = db.exec('SELECT * FROM videos ORDER BY created_at DESC');
    const videos = result.length > 0 ? result[0].values.map(row => ({
      id: row[0],
      filename: row[1],
      original_name: row[2],
      file_path: row[3],
      created_at: row[4]
    })) : [];
    res.json(videos);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/videos/:id', (req, res) => {
  try {
    const result = db.exec('SELECT * FROM videos WHERE id = ?', [req.params.id]);
    if (result.length === 0 || result[0].values.length === 0) {
      return res.status(404).json({ error: '视频不存在' });
    }
    const row = result[0].values[0];
    res.json({
      id: row[0],
      filename: row[1],
      original_name: row[2],
      file_path: row[3],
      created_at: row[4]
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/videos', upload.single('video'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: '请选择视频文件' });
    }
    
    const id = uuidv4();
    const { filename, originalname, path: filePath } = req.file;
    
    db.run(
      'INSERT INTO videos (id, filename, original_name, file_path) VALUES (?, ?, ?, ?)',
      [id, filename, originalname, filePath]
    );
    saveDatabase();
    
    res.json({
      id,
      filename,
      original_name: originalname,
      file_path: filePath
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/videos/:id', (req, res) => {
  try {
    const videoResult = db.exec('SELECT * FROM videos WHERE id = ?', [req.params.id]);
    if (videoResult.length === 0 || videoResult[0].values.length === 0) {
      return res.status(404).json({ error: '视频不存在' });
    }
    
    const filePath = videoResult[0].values[0][3];
    
    db.run('DELETE FROM notes WHERE video_id = ?', [req.params.id]);
    db.run('DELETE FROM videos WHERE id = ?', [req.params.id]);
    saveDatabase();
    
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    
    res.json({ message: '删除成功' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/videos/:videoId/notes', (req, res) => {
  try {
    const result = db.exec(
      'SELECT * FROM notes WHERE video_id = ? ORDER BY timestamp ASC',
      [req.params.videoId]
    );
    const notes = result.length > 0 ? result[0].values.map(row => ({
      id: row[0],
      video_id: row[1],
      timestamp: row[2],
      content: row[3],
      created_at: row[4]
    })) : [];
    res.json(notes);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/videos/:videoId/notes', (req, res) => {
  try {
    const { timestamp, content } = req.body;
    
    if (timestamp === undefined || !content) {
      return res.status(400).json({ error: '时间戳和内容不能为空' });
    }
    
    const id = uuidv4();
    db.run(
      'INSERT INTO notes (id, video_id, timestamp, content) VALUES (?, ?, ?, ?)',
      [id, req.params.videoId, timestamp, content]
    );
    saveDatabase();
    
    res.json({
      id,
      video_id: req.params.videoId,
      timestamp,
      content
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/notes/:id', (req, res) => {
  try {
    const { content } = req.body;
    
    if (!content) {
      return res.status(400).json({ error: '内容不能为空' });
    }
    
    const result = db.exec('SELECT * FROM notes WHERE id = ?', [req.params.id]);
    if (result.length === 0 || result[0].values.length === 0) {
      return res.status(404).json({ error: '笔记不存在' });
    }
    
    db.run('UPDATE notes SET content = ? WHERE id = ?', [content, req.params.id]);
    saveDatabase();
    
    res.json({ message: '更新成功' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/notes/:id', (req, res) => {
  try {
    const result = db.exec('SELECT * FROM notes WHERE id = ?', [req.params.id]);
    if (result.length === 0 || result[0].values.length === 0) {
      return res.status(404).json({ error: '笔记不存在' });
    }
    
    db.run('DELETE FROM notes WHERE id = ?', [req.params.id]);
    saveDatabase();
    
    res.json({ message: '删除成功' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/videos/stream/:filename', (req, res) => {
  const filename = req.params.filename;
  const filePath = path.join(uploadsDir, filename);
  
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: '视频不存在' });
  }
  
  const stat = fs.statSync(filePath);
  const fileSize = stat.size;
  const range = req.headers.range;
  
  if (range) {
    const parts = range.replace(/bytes=/, '').split('-');
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
    const chunksize = (end - start) + 1;
    const file = fs.createReadStream(filePath, { start, end });
    
    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${fileSize}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': chunksize,
      'Content-Type': 'video/mp4'
    });
    
    file.pipe(res);
  } else {
    res.writeHead(200, {
      'Content-Length': fileSize,
      'Content-Type': 'video/mp4'
    });
    
    fs.createReadStream(filePath).pipe(res);
  }
});

initDatabase().then(() => {
  app.listen(PORT, () => {
    console.log(`后端服务运行在 http://localhost:${PORT}`);
  });
});
