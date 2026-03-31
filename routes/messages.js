var express = require("express");
var router = express.Router();
var mongoose = require("mongoose");
var messageModel = require("../schemas/messages");
var userModel = require("../schemas/users");
var { CheckLogin } = require("../utils/authHandler");

router.get("/", CheckLogin, async function (req, res, next) {
  try {
    var currentUserId = String(req.user._id);

    var allMessages = await messageModel
      .find({
        $or: [{ from: currentUserId }, { to: currentUserId }]
      })
      .sort({ createdAt: -1 })
      .populate("from", "_id username email fullName avatarUrl")
      .populate("to", "_id username email fullName avatarUrl");

    var partnerMap = {};
    var lastMessages = [];

    for (var i = 0; i < allMessages.length; i++) {
      var msg = allMessages[i];
      var fromId = String(msg.from && msg.from._id ? msg.from._id : msg.from);
      var toId = String(msg.to && msg.to._id ? msg.to._id : msg.to);
      var partnerId = fromId === currentUserId ? toId : fromId;

      if (!partnerMap[partnerId]) {
        partnerMap[partnerId] = true;
        lastMessages.push(msg);
      }
    }

    res.send(lastMessages);
  } catch (error) {
    res.status(400).send({ message: error.message });
  }
});

router.get("/:userID", CheckLogin, async function (req, res, next) {
  try {
    var currentUserId = String(req.user._id);
    var targetUserId = req.params.userID;

    if (!mongoose.isValidObjectId(targetUserId)) {
      return res.status(400).send({ message: "userID khong hop le" });
    }

    var targetUser = await userModel.findOne({
      _id: targetUserId,
      isDeleted: false
    });
    if (!targetUser) {
      return res.status(404).send({ message: "userID khong ton tai" });
    }

    var messages = await messageModel
      .find({
        $or: [
          { from: currentUserId, to: targetUserId },
          { from: targetUserId, to: currentUserId }
        ]
      })
      .sort({ createdAt: 1 })
      .populate("from", "_id username email fullName avatarUrl")
      .populate("to", "_id username email fullName avatarUrl");

    res.send(messages);
  } catch (error) {
    res.status(400).send({ message: error.message });
  }
});

router.post("/", CheckLogin, async function (req, res, next) {
  try {
    var currentUserId = String(req.user._id);
    var to = req.body.to;
    var messageContent = req.body.messageContent;

    if (!to) {
      return res.status(400).send({ message: "to la bat buoc" });
    }
    if (!mongoose.isValidObjectId(to)) {
      return res.status(400).send({ message: "to khong hop le" });
    }
    if (String(to) === currentUserId) {
      return res.status(400).send({ message: "khong the gui cho chinh minh" });
    }

    var targetUser = await userModel.findOne({
      _id: to,
      isDeleted: false
    });
    if (!targetUser) {
      return res.status(404).send({ message: "user nhan khong ton tai" });
    }

    if (!messageContent) {
      return res.status(400).send({ message: "thieu messageContent" });
    }
    if (!messageContent.type || !messageContent.text) {
      return res.status(400).send({
        message: "messageContent can co type va text"
      });
    }

    if (!["file", "text"].includes(messageContent.type)) {
      return res
        .status(400)
        .send({ message: "messageContent.type chi duoc la file hoac text" });
    }

    var newMessage = new messageModel({
      from: currentUserId,
      to: to,
      messageContent: {
        type: messageContent.type,
        text: String(messageContent.text).trim()
      }
    });

    if (!newMessage.messageContent.text) {
      return res.status(400).send({ message: "messageContent.text khong duoc rong" });
    }

    await newMessage.save();
    newMessage = await newMessage.populate("from", "_id username email fullName avatarUrl");
    newMessage = await newMessage.populate("to", "_id username email fullName avatarUrl");

    res.send(newMessage);
  } catch (error) {
    res.status(400).send({ message: error.message });
  }
});

module.exports = router;
