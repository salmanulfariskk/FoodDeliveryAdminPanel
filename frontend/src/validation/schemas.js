import * as Yup from 'yup';


const trimToNull = (value) => {
  if (typeof value === 'string') {
    const v = value.trim();
    return v === '' ? null : v;
  }
  return value;
};

export const userSchema = Yup.object().shape({
  name: Yup.string()
    .transform(trimToNull)
    .required('Name is required')
    .min(2, 'Too short'),
  email: Yup.string()
    .transform((v) => (typeof v === 'string' ? v.trim() : v))
    .email('Invalid email')
    .required('Email is required'),
  mobile: Yup.string()
    .transform((v) => (typeof v === 'string' ? v.trim() : v))
    .matches(/^[0-9+\-()\s]*$/, 'Invalid phone')
    .min(7, 'Too short')
    .nullable()
});

export const categorySchema = Yup.object().shape({
  name: Yup.string().transform(trimToNull).required('Name is required'),
  description: Yup.string().max(500, 'Too long').nullable()
});

export const productSchema = Yup.object().shape({
  name: Yup.string().transform(trimToNull).required('Name is required'),
  categoryId: Yup.string().required('Category is required'),
  price: Yup.number().typeError('Price must be a number').positive('Must be > 0').required('Price is required'),
  status: Yup.string().oneOf(['active', 'inactive']).required()
});

export const orderItemSchema = Yup.object().shape({
  productId: Yup.string().required('Product is required'),
  quantity: Yup.number().typeError('Quantity must be a number').min(1, 'Minimum 1').required('Quantity is required')
});

export const orderSchema = Yup.object().shape({
  userId: Yup.string().required('User is required'),
  items: Yup.array().of(orderItemSchema).min(1, 'Add at least one item')
});