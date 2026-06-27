# Hanzala Saqib Portfolio CMS

Node.js + Express portfolio CMS with permanent JSON storage and admin dashboard.

## Admin Login
- URL: `/admin`
- Username: `admin`
- Password: `1234`

## Features
- Edit Hero, About, Contact, Skills, Services, Projects, Experience, Education
- Add / Update / Remove items
- Upload / Replace candidate photo, logo, project images, CV
- Permanent save in `data/site.json`
- Static uploads stored in `public/uploads`
- Deployable on AWS EC2 using PM2 + Nginx

## Local Run
```bash
npm install
cp .env.example .env
npm start
```
Open `http://localhost:3000`

## AWS EC2 Commands
```bash
sudo dnf update -y
sudo dnf install git nginx nodejs npm -y
sudo npm install -g pm2

git clone https://github.com/hanzalasqb/hanzala-portfolios-news.git
cd hanzala-portfolios-news
npm install
cp .env.example .env
pm2 start server.js --name portfolio-cms
pm2 save
pm2 startup
```

## Nginx Reverse Proxy
```bash
sudo nano /etc/nginx/conf.d/portfolio.conf
```
Paste:
```nginx
server {
    listen 80;
    server_name _;
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```
Then:
```bash
sudo nginx -t
sudo systemctl enable nginx
sudo systemctl restart nginx
```
