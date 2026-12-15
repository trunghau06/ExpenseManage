const express = require('express');
const router = express.Router();
const savingsGoalController = require('../controllers/savingsGoalController');
const authenticateToken = require('../middlewares/authMiddleware');

router.use(authenticateToken);

router.get('/', savingsGoalController.getSavingsGoal);
router.post('/', savingsGoalController.upsertSavingsGoal);
router.get("/items", savingsGoalController.listSavingsGoals);
router.post("/items", savingsGoalController.saveSavingsGoal);
router.put("/items/:id", savingsGoalController.saveSavingsGoal);
router.patch("/items/:id/priority", savingsGoalController.moveSavingsGoal);

router.delete("/items/:id", savingsGoalController.deleteSavingsGoal);

module.exports = router;