const mongoose = require('mongoose');

const searchshema= new mongoose.Schema({
    postId:{
        type : String,
        required:true ,

    },
     userId:{
        type : String,
        required:true ,
        unique: true  
    },
     content:{
        type : String,
        required:true ,

    },
    createdAt:{
        type : Date,
        required: true
    }
},{timestamps:true });

searchshema.index({content :'text'});
searchshema.index({createdAt :-1});

module.exports = mongoose.model('search',searchshema);

