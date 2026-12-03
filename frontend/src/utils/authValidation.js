/**
 * Client-side validation helpers for Authentication forms (Login & Register).
 */

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^(0|\+84)[0-9]{8,10}$/;

export const validateEmail = (email) => {
    const trimmed = typeof email === "string" ? email.trim() : "";
    if (!trimmed) {
        return "Vui lòng nhập địa chỉ email.";
    }
    if (!EMAIL_REGEX.test(trimmed)) {
        return "Địa chỉ email không đúng định dạng.";
    }
    return "";
};

export const validateLoginPassword = (password) => {
    if (typeof password !== "string" || password.length === 0) {
        return "Vui lòng nhập mật khẩu.";
    }
    return "";
};

export const validateRegisterPassword = (password) => {
    if (typeof password !== "string" || password.trim().length === 0) {
        return "Vui lòng nhập mật khẩu.";
    }
    const hasLetter = /[A-Za-z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    const hasSpecial = /[^A-Za-z0-9\s]/.test(password);

    if (password.length < 6 || !hasLetter || !hasNumber || !hasSpecial) {
        return "Mật khẩu phải có tối thiểu 6 ký tự, bao gồm chữ, số và ký tự đặc biệt.";
    }
    return "";
};

export const validateName = (name) => {
    const trimmed = typeof name === "string" ? name.trim() : "";
    if (!trimmed) {
        return "Vui lòng nhập họ và tên.";
    }
    if (trimmed.length < 2) {
        return "Họ và tên phải có tối thiểu 2 ký tự.";
    }
    return "";
};

export const validatePhone = (phone) => {
    const normalized = typeof phone === "string" ? phone.replace(/\s+/g, "").trim() : "";
    if (!normalized) {
        return "Vui lòng nhập số điện thoại.";
    }
    if (!PHONE_REGEX.test(normalized)) {
        return "Số điện thoại không hợp lệ ";
    }
    return "";
};

export const validateLoginForm = ({ email, password }) => {
    const errors = {
        email: validateEmail(email),
        password: validateLoginPassword(password),
    };
    const isValid = !errors.email && !errors.password;
    return { isValid, errors };
};

export const validateRegisterForm = ({ name, email, password, phone }) => {
    const errors = {
        name: validateName(name),
        email: validateEmail(email),
        password: validateRegisterPassword(password),
        phone: validatePhone(phone),
    };
    const isValid = !errors.name && !errors.email && !errors.password && !errors.phone;
    return { isValid, errors };
};
