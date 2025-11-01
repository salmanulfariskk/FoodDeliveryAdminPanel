import React from 'react';
import { ErrorMessage } from 'formik';



export function FormCard({ title, description, children, className = '' }) {
  return (
    <div className={`bg-white shadow rounded p-6 ${className}`}>
      {title && <h2 className="text-lg font-semibold mb-1">{title}</h2>}
      {description && <div className="text-sm text-gray-500 mb-4">{description}</div>}
      {children}
    </div>
  );
}

export function FieldRow({ children, className = '' }) {
  return <div className={`flex flex-wrap gap-4 items-end ${className}`}>{children}</div>;
}

export function ErrorText({ name }) {
  return <ErrorMessage name={name} component="div" className="text-red-600 text-sm mt-1" />;
}

export function Input(props) {
  const { field, label, placeholder = '', type = 'text', id, form, className = '', ...rest } = props;
  const name = (field && field.name) || props.name || id;
  const value = (field && field.value) ?? props.value ?? '';
  const onChange = (field && field.onChange) || props.onChange;
  const onBlur = (field && field.onBlur) || props.onBlur;

  return (
    <div className={`w-full ${className}`}>
      {label && <label htmlFor={name} className="block text-sm font-medium mb-1">{label}</label>}
      <input
        id={name}
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        placeholder={placeholder}
        className="p-2 border rounded w-full focus:outline-none focus:ring-2 focus:ring-blue-200"
        {...rest}
      />
      <ErrorText name={name} />
    </div>
  );
}

export function Select(props) {
  const { field, label, options = [], id, form, className = '', ...rest } = props;
  const name = (field && field.name) || props.name || id;
  const value = (field && field.value) ?? props.value ?? '';
  const onChange = (field && field.onChange) || props.onChange;
  const onBlur = (field && field.onBlur) || props.onBlur;

  return (
    <div className={`w-full ${className}`}>
      {label && <label htmlFor={name} className="block text-sm font-medium mb-1">{label}</label>}
      <select
        id={name}
        name={name}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        className="p-2 border rounded w-full focus:outline-none focus:ring-2 focus:ring-blue-200"
        {...rest}
      >
        <option value="">Select</option>
        {options.map(opt => {
          const val = opt.value ?? opt._id;
          const lab = opt.label ?? opt.name ?? String(val);
          return <option key={val} value={val}>{lab}</option>;
        })}
      </select>
      <ErrorText name={name} />
    </div>
  );
}

export function FileInput({ field, label, onFileChange, accept = 'image/*', className = '' }) {
  const name = (field && field.name) || 'file';
  return (
    <div className={`w-full ${className}`}>
      {label && <label className="block text-sm font-medium mb-1">{label}</label>}
      <input type="file" accept={accept} onChange={onFileChange} className="w-full" />
      <ErrorText name={name} />
    </div>
  );
}

export function TextArea({ field, label, placeholder = '', className = '' }) {
  const name = (field && field.name) || 'textarea';
  const value = (field && field.value) ?? '';
  const onChange = (field && field.onChange);
  return (
    <div className={`w-full ${className}`}>
      {label && <label className="block text-sm font-medium mb-1">{label}</label>}
      <textarea
        id={name}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="p-2 border rounded w-full focus:outline-none focus:ring-2 focus:ring-blue-200"
        rows={4}
      />
      <ErrorText name={name} />
    </div>
  );
}

export function ActionButton({ children, loading, type = 'button', color = 'blue', className = '', ...rest }) {
  const base = 'px-4 py-2 rounded text-white';
  const colors = {
    blue: 'bg-blue-600 hover:bg-blue-700',
    green: 'bg-green-600 hover:bg-green-700',
    red: 'bg-red-600 hover:bg-red-700',
    gray: 'bg-gray-600 hover:bg-gray-700'
  };
  return (
    <button type={type} className={`${base} ${colors[color] || colors.blue} ${className}`} disabled={loading} {...rest}>
      {loading ? 'Please wait...' : children}
    </button>
  );
}