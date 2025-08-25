const logger = require('../utils/logger');

const authentication=async(req,res,next)=>{
     const userId= req.headers['x-user-id'];
    
     if(!userId){
        logger.warn("userid doesn't exit ");
        res.status(400).json({
            success: false,
            message:" failed , no userid "
        })
     }
     req.user= userId;
 next();
 

}
module.exports= authentication