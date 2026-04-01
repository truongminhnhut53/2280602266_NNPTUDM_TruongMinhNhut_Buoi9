var express = require("express");
var router = express.Router();
const multer = require("multer");
const path = require("path");

let messageController = require("../controllers/messages");
let { CheckLogin } = require("../utils/authHandler");

// Cấu hình Multer để upload file
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    let destPath = path.join(__dirname, "../public/images/");
    cb(null, destPath);
  },
  filename: function (req, file, cb) {
    let uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + "-" + file.originalname);
  }
});

const upload = multer({ storage: storage });

// API 3: Lấy message cuối cùng của mỗi user mà user hiện tại nhắn tin hoặc user khác nhắn cho user hiện tại
// Lưu ý: route "/" nằm trên route "/:userID" để tránh match nhầm
router.get("/", CheckLogin, async function (req, res, next) {
  try {
    let currentUserId = req.user._id;
    let result = await messageController.getLastMessageForCurrentUser(currentUserId);
    res.send(result);
  } catch (error) {
    res.status(400).send({ message: error.message });
  }
});

// API 1: Lấy toàn bộ message from: user hiện tại, to :userID và from: userID và to:user hiện tại
router.get("/:userID", CheckLogin, async function (req, res, next) {
  try {
    let currentUserId = req.user._id;
    let targetUserId = req.params.userID;
    let result = await messageController.getMessagesBetweenUsers(currentUserId, targetUserId);
    res.send(result);
  } catch (error) {
    res.status(400).send({ message: error.message });
  }
});

// API 2: Post nội dung
router.post("/", CheckLogin, upload.single("file"), async function (req, res, next) {
  try {
    let currentUserId = req.user._id;
    let to = req.body.to;
    
    // Mặc định type là text và lấy text từ req.body.text
    let type = "text";
    let textContent = req.body.text;
    
    // Cập nhật type và text nếu có file upload
    if (req.file) {
      type = "file";
      // Đường dẫn file sau khi lưu. Phục vụ qua static file của Express public
      textContent = "/images/" + req.file.filename;
    } else if (req.body.file) {
      // Đề phòng trường hợp frontend không gửi multipart/form-data mà gửi đường link base64/url trực tiếp qua body
      type = "file";
      textContent = req.body.file;
    } else if (req.body.type === "file" && req.body.text) {
      type = "file";
      textContent = req.body.text; // URL path được truyền thẳng trực tiếp vào trường text
    }

    // Validation
    if (!to) {
      return res.status(400).send({ message: "Người nhận (to) là bắt buộc" });
    }
    if (!textContent) {
      return res.status(400).send({ message: "Nội dung (text/file) là bắt buộc" });
    }

    let result = await messageController.createMessage(currentUserId, to, type, textContent);
    res.send(result);
  } catch (error) {
    res.status(400).send({ message: error.message });
  }
});

module.exports = router;
