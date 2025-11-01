const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const upload = require('../config/cloudinary');

router.get('/', productController.list);
router.post('/', upload.single('image'), productController.create);
router.put('/:id', upload.single('image'), productController.update);
router.delete('/:id', productController.remove);

module.exports = router;