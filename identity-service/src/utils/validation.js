const joi= require('joi');


const validation =(data)=>{
    const schema = joi.object({
        username : joi.string().min(3).max(10).required(),
        email : joi.string().email().required(),
         password : joi.string().min(6).required()

    })

    return schema.validate(data);
}

const validationlogin =(data)=>{
    const schema = joi.object({
        username : joi.string().min(3).max(10).required(),
        email : joi.string().email().required(),
         password : joi.string().min(6).required()

    })

    return schema.validate(data);
}

module.exports= {validation,validationlogin}