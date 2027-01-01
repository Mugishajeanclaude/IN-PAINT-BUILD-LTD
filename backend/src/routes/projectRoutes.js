const express = require('express');
const auth = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const { listProjects, getProject, createProject, updateProject, deleteProject } = require('../controllers/projectController');

const router = express.Router();

router.get('/', listProjects);
router.get('/:id', getProject);
router.use(auth, authorize('admin', 'technician'));
router.post('/', createProject);
router.patch('/:id', updateProject);
router.delete('/:id', authorize('admin'), deleteProject);

module.exports = router;
