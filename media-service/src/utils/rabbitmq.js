const amqp= require('amqplib');
const logger= require('./logger');

const EXCHANGE_NAME = 'facebook_events'
let connection =null;
let channel = null;
 async function connectionrabbit(){
     try{
              
     connection = await amqp.connect(process.env.RABBITMQ_URI);
     channel= await  connection.createChannel();

     await channel.assertExchange(EXCHANGE_NAME,'topic',{durable :false});
     logger.info("connect to channel");
     console.log("connect to channel");

     return channel


     }catch(e){
        logger.info('catch error ocurred in rabbitmq ',e);
     } 
}

async function publishEvent(routingkey,message){
   if(!channel){
      await connectionrabbit();
   }

   channel.publish(
      EXCHANGE_NAME,
      routingkey,
      Buffer.from(JSON.stringify(message))
   );

   logger.info(`channel got publushed ${routingkey}`);
}

async function consume(routingkey, callback) {
  if (!channel) {
    await connectionrabbit();
  }

  // Correction 1: assertQueue instead of assertExchange
  // This correctly creates a temporary queue (mailbox) for the consumer.
  const q = await channel.assertQueue("", { exclusive: true });

  await channel.bindQueue(q.queue, EXCHANGE_NAME, routingkey);

  channel.consume(q.queue, (msg) => {
    if (msg !== null) {
      // Correction 2: toString() instead of toStringify()
      // This correctly converts the message content from a buffer to a string.
      const content = JSON.parse(msg.content.toString()); 
      callback(content);
      channel.ack(msg);
    }
  });

  logger.info(`subscrbed to event ${routingkey}`);
}
module.exports= {connectionrabbit,publishEvent,consume}