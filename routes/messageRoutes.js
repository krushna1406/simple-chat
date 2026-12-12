const router = require('express').Router();
const fs = require('fs');
const path = require('path');

const data_dir = path.join(__dirname, '..', 'data');
const data_file = path.join(data_dir, 'messages.json');

function loadMessages() {
   try {
      return JSON.parse(fs.readFileSync(data_file, 'utf8'));
   } catch (err) {
      return [];
   }
}

async function saveMessages() {
   await fs.promises.mkdir(data_dir, { recursive: true });
   const tmp = data_file + '.tmp';
   await fs.promises.writeFile(tmp, JSON.stringify(messages, null, 2));
   await fs.promises.rename(tmp, data_file);
}

const messages = loadMessages();

router.get('/messages', (req, res) => {
   res.status(200).json(messages);
});

router.post('/messages', async (req, res) => {
   const name = req.body?.name?.trim();
   const text = req.body?.text?.trim();

   if (!name) {
      return res.status(400).json("Name must be given !");
   }

   if (!text) {
      return res.status(400).json("Empty message is not allowed !");
   }

   const newMsg = {
      name,
      text,
      timeStamp: new Date()
   };
   messages.push(newMsg);

   try {
      await saveMessages();

      const io = req.app.get('io');
      io.emit('newMessage', newMsg);
      
      res.status(201).json("Message Added !");
   } catch (err) {
      console.error('Failed to save messages:', err);
      messages.pop();
      res.status(500).json("Could not save message !");
   }
});

module.exports = router;
