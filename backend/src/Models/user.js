import { execute } from "../config/db.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";

class User {
  static async registerUser(userData) {
    const { name, email, password, phone, profile_image } = userData;
  
    // Generate user_id
    const namePrefix = name.slice(0, 3).toUpperCase();
    const randomSuffix = crypto.randomInt(1000, 9999);
    const user_id = `${namePrefix}${randomSuffix}`;
  
    const hashedPassword = await bcrypt.hash(password, 6);
  
    // Set default image path (relative to your public folder)
    const defaultImagePath = '/images/default-profile.avif';
    const finalProfileImage = profile_image || defaultImagePath;
    
    const createdAt = new Date();
    const updatedAt = createdAt;
    const lastLogin = null; 
    const status = 'active';

    try {
      const result = await execute(
        `INSERT INTO users 
         (user_id, name, email, password, phone, profile_image, created_at, updated_at, last_login, status) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          user_id, 
          name, 
          email, 
          hashedPassword, 
          phone, 
          finalProfileImage,
          createdAt,
          updatedAt,
          lastLogin,
          status
        ]
      );
  
      return { 
        user_id, 
        profile_image: finalProfileImage,
        created_at: createdAt,
        status
      };
    } catch (err) {
      throw new Error("Error registering user: " + err.message);
    }
  }

static async loginUserDetails(email, password) {
  const rows = await execute(
    "SELECT * FROM users WHERE email = ?",
    [email]
  );

  if (!rows || rows.length === 0) {
    throw new Error("User not found");
  }

  const user = rows[0];

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throw new Error("Invalid password");
  }

  const jwtSecret = process.env.JWT_PASS;
  if (!jwtSecret) {
    throw new Error("JWT_PASS is not configured in environment variables");
  }

  const token = jwt.sign(
    { user_id: user.user_id, email: user.email },
    jwtSecret,
    { expiresIn: "30d" }
  );

  return {
    user,
    token,
  };
}


  static async updateUser(user_id, userData) {
    const { name, email } = userData;
    const result = await execute(
      "UPDATE users SET name = ?, email = ? WHERE user_id = ?",
      [name, email, user_id]
    );
    return result;
  }

  static async deleteUser(user_id) {
    const result = await execute("DELETE FROM users WHERE user_id = ?", [
      user_id,
    ]);
    return result;
  }
}

export default User;
