# Cài đặt thư viện nếu thư mục node_modules chưa tồn tại
if (!(Test-Path "node_modules")) {
    Write-Host "Installing dependencies..." -ForegroundColor Cyan
    npm install
}

# Kiểm tra xem có file .env chưa, nếu chưa thì tạo từ .env.example
if (!(Test-Path ".env")) {
    Write-Host "Creating .env file from .env.example..." -ForegroundColor Green
    Copy-Item ".env.example" -Destination ".env"
}

# Kiểm tra xem Docker có đang chạy không
Write-Host "Checking if Docker is running..." -ForegroundColor Cyan
$dockerStatus = docker info 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host "ERROR: Docker is not running. Please start Docker Desktop first!" -ForegroundColor Red
    exit 1
}

# Bật Docker Compose để chạy PostgreSQL container (chạy ngầm)
Write-Host "Starting PostgreSQL via Docker Compose..." -ForegroundColor Cyan
docker-compose up -d

# Chờ một chút để database khởi động xong
Write-Host "Waiting 5 seconds for database to initialize..." -ForegroundColor Yellow
Start-Sleep -Seconds 5

# Chạy project NestJS ở chế độ dev
Write-Host "Starting NestJS application..." -ForegroundColor Cyan
npm run start:dev
