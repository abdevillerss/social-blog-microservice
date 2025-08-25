const  deleteFromCloudinary = require('../utils/cloudinary')



const handlePostdelete = async (event)=>{
    console.log(event,'event started ');
    const {postId, mediaId}=event ;
    try{
             const mediadelete = await Media.find({_id:{$in : mediaId}});
          for(const media of mediaId){
            await deleteFromCloudinary(media.publicId);
            await Media.findByIdAndDelete(media._id);

            logger(`media ${mediaId} deleted related to post ${postId}`);
          }
    }catch(e){
        logger.error(e," error while creating the post ");
    }
}

module.exports= handlePostdelete
