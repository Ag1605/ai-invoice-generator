import express from "express";
import bcrypt from "bcryptjs";

import User from "../models/User.js";

const router = express.Router();


// ==========================================
// SIGNUP
// ==========================================

router.post("/signup", async (req, res) => {

  try {

    const {
      name,
      email,
      password,
    } = req.body;


    // ==========================================
    // VALIDATION
    // ==========================================

    if (!name || !email || !password) {

      return res.status(400).json({

        success: false,

        message: "Please fill in all fields",

      });

    }


    // ==========================================
    // CHECK PASSWORD LENGTH
    // ==========================================

    if (password.length < 6) {

      return res.status(400).json({

        success: false,

        message: "Password must be at least 6 characters",

      });

    }


    // ==========================================
    // CHECK EXISTING USER
    // ==========================================

    const existingUser = await User.findOne({
      email: email.toLowerCase(),
    });


    if (existingUser) {

      return res.status(409).json({

        success: false,

        message: "User already exists",

      });

    }


    // ==========================================
    // HASH PASSWORD
    // ==========================================

    const hashedPassword = await bcrypt.hash(
      password,
      10
    );


    // ==========================================
    // CREATE USER
    // ==========================================

    const user = await User.create({

      name,

      email: email.toLowerCase(),

      password: hashedPassword,

    });


    // ==========================================
    // RESPONSE
    // ==========================================

    res.status(201).json({

      success: true,

      message: "Account created successfully",

      user: {

        id: user._id,

        name: user.name,

        email: user.email,

      },

    });

  } catch (error) {

    console.error(
      "Signup error:",
      error
    );


    res.status(500).json({

      success: false,

      message: "Failed to create account",

      error: error.message,

    });

  }

});



// ==========================================
// LOGIN
// ==========================================

router.post("/login", async (req, res) => {

  try {

    const {
      email,
      password,
    } = req.body;


    // ==========================================
    // VALIDATION
    // ==========================================

    if (!email || !password) {

      return res.status(400).json({

        success: false,

        message: "Please enter email and password",

      });

    }


    // ==========================================
    // FIND USER
    // ==========================================

    const user = await User.findOne({
      email: email.toLowerCase(),
    });


    if (!user) {

      return res.status(401).json({

        success: false,

        message: "Invalid email or password",

      });

    }


    // ==========================================
    // CHECK PASSWORD
    // ==========================================

    const passwordMatch = await bcrypt.compare(
      password,
      user.password
    );


    if (!passwordMatch) {

      return res.status(401).json({

        success: false,

        message: "Invalid email or password",

      });

    }


    // ==========================================
    // LOGIN SUCCESS
    // ==========================================

    res.status(200).json({

      success: true,

      message: "Login successful",

      user: {

        id: user._id,

        name: user.name,

        email: user.email,

      },

    });

  } catch (error) {

    console.error(
      "Login error:",
      error
    );


    res.status(500).json({

      success: false,

      message: "Failed to login",

      error: error.message,

    });

  }

});



export default router;