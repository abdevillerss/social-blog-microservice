const express= require('express');

const {createpost,getallpost,getsinglepost,deletepost}= require('../controller/post-controller');
const authentication= require('../middleware/authmiddleware')


const router= express.Router();
router.use(authentication);


router.post('/createpost',createpost);
router.get('/getallpost', getallpost); // Matches the incoming request

// 2. Dynamic, parameterized routes MUST come last.
router.get('/:id', getsinglepost);
router.delete('/:id',deletepost);


module.exports= router