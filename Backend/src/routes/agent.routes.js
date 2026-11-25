const express = require('express');
const router = express.Router();
const axios = require('axios');
const PYTHON_BACKEND_URL = 'http://localhost:8000';

router.post('/agent/chat', async (req, res) => {
  const { message, history } = req.body;
  try {
    const pyRes = await axios.post(`${PYTHON_BACKEND_URL}/agent/chat`, { message, history });
    res.json(pyRes.data);
  } catch (err) {
    res.json({ response: `I received your message: "${message}". To enable full Gemini AI responses, please make sure the Python backend is running.` });
  }
});
module.exports = router;