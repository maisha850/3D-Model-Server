 const express = require('express');
 const app = express()
 const cors = require('cors');
 const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
 var admin = require("firebase-admin");

var serviceAccount = require("./d-models-firebase-adminsdk.json");


 const port = process.env.PORT || 3000;
  app.use(cors());
  app.use(express.json())
  admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const uri = "mongodb+srv://3dmodel:jywr5ZK5l5xhW2N0@cluster0.6aaggy0.mongodb.net/?appName=Cluster0";
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

const verifyToken = async(req , res , next)=>{
console.log(req.headers.authorization)
const authorization = req.headers.authorization
if(!authorization){
  return res.status(401).send({message : 'unauthorized access. Token not found'})
}
const token = authorization.split(' ')[1]
try{
await admin.auth().verifyIdToken(token)

next()
}
catch{
  return res.status(401).send({message : 'unauthorized access'})
}

  
}


  app.get('/',(req , res)=>{
    res.send('3D model server is running')
  })
  async function run() {
  try {
    await client.connect();

    const db = client.db('3d_Model')
    const modelCollection = db.collection('models')
    const downloadCollection = db.collection('downloads')
    app.get('/models' , async(req ,res)=>{
      const cursor = modelCollection.find();
      const result = await cursor.toArray()
      res.send(result)
    })
    app.get('/models/:id', verifyToken, async(req,res)=>{
      const id = req.params.id;
      const query = {_id: new ObjectId(id)}
      const result = await modelCollection.findOne(query)
      res.send(result)
    })
    app.get('/latestModel' , async(req , res)=>{
      const cursor = modelCollection.find().sort({created_at: -1}).limit(6)
      const result = await cursor.toArray()
      res.send(result)
    })
    app.post('/models', async(req , res)=>{
      const newUser= req.body
      console.log(newUser)
      const result =  await modelCollection.insertOne(newUser)
      res.send(result)
    })
    app.put('/models/:id' , async(req , res)=>{
      const id = req.params.id
      const data = req.body 
       const query ={ _id : new ObjectId(id)}
      const update ={
        $set: data
      }
      const result = await modelCollection.updateOne(query , update)
      res.send(result)
    })
    app.delete('/models/:id' , async(req , res)=>{
      const id = req.params.id
      const query ={ _id : new ObjectId(id)}
      const result = await modelCollection.deleteOne(query)
      res.send(result)
    })
    app.delete('/downloads/:id' , async(req , res)=>{
      const id = req.params.id
      const query ={ _id : new ObjectId(id)}
      const result = await downloadCollection.deleteOne(query)
      res.send(result)
    })
    app.get('/myModels', verifyToken,  async(req , res)=>{
      const email = req.query.email;
      const cursor = modelCollection.find({created_by:email})
      const result = await cursor.toArray()
      res.send(result)
    })
    app.get('/downloads' , verifyToken , async(req , res)=>{
      const email = req.query.email;
      const cursor = downloadCollection.find({downloaded_by : email})
      const result = await cursor.toArray()
      res.send(result)
    })
    app.post('/downloads/:id' , async(req , res)=>{
      const id =req.params.id
      const data = req.body;

        const result = await downloadCollection.insertOne(data)
      const query = {_id : new ObjectId(id)}
      const update = {
        $inc: {
          downloads : 1
        }
      }
      const downloadsCount = await modelCollection.updateOne(query , update)
    
      res.send({result ,downloadsCount})
    })
    app.get('/search' , async(req , res)=>{
      const search_text = req.query.name
      const result = await modelCollection.find({name: {$regex : search_text , $options: 'i'}}).toArray()
      res.send(result)
    })
    await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
run().catch(console.dir);
  app.listen(port ,()=>{
    console.log(`3d model server is running on port: ${port}`)
  })