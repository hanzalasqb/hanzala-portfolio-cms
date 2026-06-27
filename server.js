require('dotenv').config();
const express = require('express');
const session = require('express-session');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data', 'site.json');
const UPLOAD_DIR = path.join(__dirname, 'public', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, UPLOAD_DIR),
  filename: (_, file, cb) => {
    const safe = Date.now() + '-' + file.originalname.replace(/[^a-zA-Z0-9.\-_]/g, '-');
    cb(null, safe);
  }
});
const upload = multer({ storage });

function readData(){ return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')); }
function writeData(data){ fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2)); }
function auth(req,res,next){ if(req.session && req.session.loggedIn) return next(); res.redirect('/admin/login'); }
function setByPath(obj, keyPath, value){
  const parts = keyPath.split('.'); let cur = obj;
  while(parts.length > 1){ const p = parts.shift(); cur[p] ??= {}; cur = cur[p]; }
  cur[parts[0]] = value;
}

app.set('view engine', 'ejs');
app.use(express.urlencoded({ extended: true, limit: '25mb' }));
app.use(express.json({ limit: '25mb' }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({ secret: process.env.SESSION_SECRET || 'portfolio-secret', resave:false, saveUninitialized:false }));

app.get('/', (req,res) => res.render('index', { site: readData() }));
app.get('/admin/login', (req,res) => res.render('login', { error: null }));
app.post('/admin/login', (req,res) => {
  if(req.body.username === (process.env.ADMIN_USER || 'admin') && req.body.password === (process.env.ADMIN_PASS || '1234')){
    req.session.loggedIn = true; return res.redirect('/admin');
  }
  res.render('login', { error: 'Wrong username or password' });
});
app.get('/admin/logout', (req,res) => req.session.destroy(() => res.redirect('/admin/login')));
app.get('/admin', auth, (req,res) => res.render('admin', { site: readData(), saved: req.query.saved }));

app.post('/admin/update-text', auth, (req,res) => {
  const data = readData();
  Object.entries(req.body).forEach(([k,v]) => setByPath(data, k, v));
  writeData(data); res.redirect('/admin?saved=Text updated');
});

app.post('/admin/upload', auth, upload.single('file'), (req,res) => {
  const data = readData();
  if(req.file && req.body.target){ setByPath(data, req.body.target, '/uploads/' + req.file.filename); }
  writeData(data); res.redirect('/admin?saved=File uploaded');
});

app.post('/admin/delete-file', auth, (req,res) => {
  const data = readData();
  if(req.body.target){ setByPath(data, req.body.target, ''); }
  writeData(data); res.redirect('/admin?saved=File removed from section');
});

app.post('/admin/add/:section', auth, upload.single('image'), (req,res) => {
  const data = readData(); const section = req.params.section;
  if(!Array.isArray(data[section])) data[section] = [];
  const item = { ...req.body };
  if(req.file) item.image = '/uploads/' + req.file.filename;
  data[section].push(item); writeData(data); res.redirect('/admin?saved=Item added');
});

app.post('/admin/update/:section/:index', auth, upload.single('image'), (req,res) => {
  const data = readData(); const {section,index} = req.params;
  if(Array.isArray(data[section]) && data[section][index]){
    data[section][index] = { ...data[section][index], ...req.body };
    if(req.file) data[section][index].image = '/uploads/' + req.file.filename;
  }
  writeData(data); res.redirect('/admin?saved=Item updated');
});

app.post('/admin/delete/:section/:index', auth, (req,res) => {
  const data = readData(); const {section,index} = req.params;
  if(Array.isArray(data[section])) data[section].splice(Number(index), 1);
  writeData(data); res.redirect('/admin?saved=Item removed');
});

app.listen(PORT, () => console.log(`Portfolio CMS running on http://localhost:${PORT}`));
