const express = require('express');
const auth = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const { listProducts, getProduct, createProduct, updateProduct, deleteProduct } = require('../controllers/productController');

const router = express.Router();

router.get('/', listProducts);
router.get('/:slug', getProduct);
router.use(auth, authorize('admin', 'technician'));
router.post('/', createProduct);
router.patch('/:id', updateProduct);
router.delete('/:id', deleteProduct);

module.exports = router;
