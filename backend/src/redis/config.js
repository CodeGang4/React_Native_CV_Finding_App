/** Nhập hàm tạo client từ thư viện redis */
const { createClient } = require('redis');
/** Cấu hình biến môi trường từ file .env */
require('dotenv').config();

/** Lấy URL Redis từ biến môi trường */
const REDIS_URL = process.env.REDIS_URL;

/** Định nghĩa client giả để tránh lỗi khi không có Redis */
const NOOP_CLIENT = {
    isConnected: false,
    async get() { return null; },
    async setEx() { return null; },
    async set() { return null; },
    async del() { return null; },
    on() { },
    quit() { },
    disconnect() { }
};

/** Khởi tạo biến instance cho client */
let client_instance = NOOP_CLIENT;

/** Kiểm tra xem URL Redis có tồn tại không */
if (!REDIS_URL) {
    /** Cảnh báo nếu không có cấu hình Redis */
    console.warn('REDIS_URL not set. Using no-op Redis client.');
} else {
    /** Thử nghiệm khởi tạo client thực tế */
    try {
        /** Tạo client Redis sử dụng createClient */
        client_instance = createClient({ 
            url: REDIS_URL,
            socket: {
                /** Thiết lập không tự động kết nối lại */
                reconnectStrategy: false, 
                /** Thiết lập thời gian chờ kết nối */
                connectTimeout: 5000,  
            }
        });

        /** Biến kiểm tra xem lỗi đã được log chưa */
        let error_logged = false;
        /** Đăng ký sự kiện lỗi cho client */
        client_instance.on('error', (err) => {
            /** Kiểm tra điều kiện để log lỗi */
            if (!error_logged) {
                /** Log lỗi kết nối Redis */
                console.error('Redis connection failed:', err.code || err.message);
                /** Cảnh báo fallback sang no-op client */
                console.warn('Falling back to no-op Redis client. Fix REDIS_URL to enable Redis.');
                /** Đánh dấu lỗi đã được log */
                error_logged = true;
            }
        });

        /** Gọi hàm bất đồng bộ để kết nối */
        (async () => {
            /** Thử thực hiện kết nối */
            try {
                /** Chờ đợi kết nối thành công */
                await client_instance.connect();
                /** Gán trạng thái đã kết nối */
                client_instance.isConnected = true;
                /** Log thông báo kết nối thành công */
                console.log('Redis connected');
            } catch (err) {
                /** Gán trạng thái chưa kết nối */
                client_instance.isConnected = false;
                /** Thử đóng client và bắt lỗi nếu có */
                await client_instance.quit().catch(() => {}); 
                /** Gán lại instance thành no-op client */
                client_instance = NOOP_CLIENT;
                /** Log lỗi kết nối thực tế */
                console.error('Redis connection failed:', err.code || err.message);
                /** Cảnh báo đang sử dụng no-op client */
                console.warn('Using no-op Redis client. Fix REDIS_URL to enable Redis.');
            }
        })();

    /** Tiếp tục bắt lỗi nếu việc tạo client thất bại */
    } catch (err) {
        /** Log lỗi tạo client */
        console.error('Redis client creation failed:', err.message);
        /** Quay lại dùng no-op client */
        client_instance = NOOP_CLIENT;
    }
}

/** Xuất client_instance ra để sử dụng */
module.exports = client_instance;
