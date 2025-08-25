const express = require('express');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const shortid = require('shortid');

const app = express();
const PORT = process.env.PORT || 3000;

// Upload folder
const uploadFolder = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadFolder)) fs.mkdirSync(uploadFolder);

// Multer config
const storage = multer.diskStorage({
  destination: uploadFolder,
  filename: (req, file, cb) => {
    const id = shortid.generate();
    const ext = path.extname(file.originalname);
    cb(null, id + ext);
  }
});
const upload = multer({ storage });

// Serve static files
app.use(express.static('public'));
app.use('/uploads', express.static('uploads'));

// Store mapping ID -> filename
let videos = {};

// Upload endpoint
app.post('/upload', upload.single('video'), (req, res) => {
  const file = req.file;
  const id = path.parse(file.filename).name;
  videos[id] = file.filename;

  // Schedule deletion after 2 days
  setTimeout(() => {
    const filePath = path.join(uploadFolder, file.filename);
    fs.unlink(filePath, () => { delete videos[id]; });
  }, 2 * 24 * 60 * 60 * 1000); // 2 days

  // Full URL for Discord sharing
  const fullUrl = `${req.protocol}://${req.get('host')}/uploads/${file.filename}`;
  res.json({ url: fullUrl, id });
});

// Delete endpoint
app.delete('/delete/:id', (req, res) => {
  const id = req.params.id;
  const filename = videos[id];
  if (filename) {
    fs.unlink(path.join(uploadFolder, filename), () => { delete videos[id]; });
    res.json({ success: true });
  } else res.status(404).json({ success: false });
});

app.listen(PORT, () => console.log(`ZyphorVideos running on port ${PORT}`));
