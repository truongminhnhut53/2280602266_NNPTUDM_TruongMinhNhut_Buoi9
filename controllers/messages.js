let messageModel = require('../schemas/messages');
let mongoose = require('mongoose');

module.exports = {
  getMessagesBetweenUsers: async function(currentUserId, targetUserId) {
    return await messageModel.find({
      $or: [
        { from: currentUserId, to: targetUserId },
        { from: targetUserId, to: currentUserId }
      ]
    }).sort({ createdAt: 1 }) // Sắp xếp tin nhắn cũ đến mới
      .populate('from to', 'username fullName avatarUrl');
  },
  
  createMessage: async function(from, to, type, text) {
    let newMessage = new messageModel({
      from,
      to,
      messageContent: {
        type,
        text
      }
    });
    let savedMessage = await newMessage.save();
    return await messageModel.findById(savedMessage._id).populate('from to', 'username fullName avatarUrl');
  },
  
  getLastMessageForCurrentUser: async function(currentUserId) {
    let userId = new mongoose.Types.ObjectId(currentUserId);
    
    // Group by đối tác trò chuyện (người gửi hoặc người nhận khác với user hiện tại)
    let latestMessages = await messageModel.aggregate([
      {
        $match: {
          $or: [
            { from: userId },
            { to: userId }
          ]
        }
      },
      {
        $sort: { createdAt: -1 } // Sắp xếp mới nhất trước
      },
      {
        $group: {
          _id: {
            $cond: [
              { $eq: ["$from", userId] }, // Nếu from là user hiện tại
              "$to", // Thì group theo người nhận
              "$from" // Ngược lại thì group theo người gửi
            ]
          },
          lastMessageId: { $first: "$_id" } // Lấy ID của tin nhắn đầu tiên (mới nhất)
        }
      }
    ]);

    let messageIds = latestMessages.map(m => m.lastMessageId);
    
    // Tìm các tin nhắn bằng các IDs, và populate dữ liệu user
    let resultMessages = await messageModel.find({ _id: { $in: messageIds } })
      .sort({ createdAt: -1 })
      .populate('from', 'username fullName avatarUrl')
      .populate('to', 'username fullName avatarUrl');
      
    return resultMessages;
  }
};
