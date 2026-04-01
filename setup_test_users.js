let mongoose = require('mongoose');
let userModel = require('./schemas/users');
let roleModel = require('./schemas/roles');

mongoose.connect('mongodb://localhost:27017/NNPTUD-S4').then(async () => {
    let user1 = await userModel.findOne({ username: "testuser1" });
    let user2 = await userModel.findOne({ username: "testuser2" });

    console.log("USER1_ID=" + user1._id.toString());
    console.log("USER2_ID=" + user2._id.toString());
    mongoose.disconnect();
}).catch(err => {
  console.error(err);
});
