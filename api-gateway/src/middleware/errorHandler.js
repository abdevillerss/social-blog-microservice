const logger = require('../utils/logger');

const errorHandle =(error,req,res,next)=>{
    logger.error(error.stack);

    res.status(error.status|| 500).json({
        message:error.message || "internal error "
    })
}

module.exports= errorHandle;