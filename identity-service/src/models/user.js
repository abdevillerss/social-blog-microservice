const mongoose = require('mongoose');
const argon2 = require('argon2');

const UserSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true,
        trim: true,
        unique: true
    },
    email: {
        type: String,
        required: true,
        trim: true,
        unique: true,
        lowercase: true
    },
    password: {
        type: String,
        required: true,
        minlength:[6,"minimum 6 letter password should be there"]
    }
},{
    timestamps:true
});

UserSchema.pre('save',async function (next){
    try{
          if(this.isModified('password')){
            this.password= await argon2.hash(this.password);
          }
    }catch(e){
        console.error(e,"error occured at models/user.js 31 ");
    }
})


//  comparing passwords

UserSchema.methods.comparePassword = async function(enterpassword){
    try{
       return await argon2.verify(this.password,enterpassword);
    }catch(error){
        throw error;
    }
} 

UserSchema.index({ name:'text'})

module.exports = mongoose.model('User', UserSchema);
