"use client";
import { Slot } from "@radix-ui/react-slot";
import * as React from "react";

function cn(...args) { return args.filter(Boolean).join(" "); }

const StoreContext = React.createContext(null);
const FileUploadContext = React.createContext(null);

function useLazyRef(fn) {
  const ref = React.useRef(null);
  if (ref.current === null) ref.current = fn();
  return ref;
}
function useStoreContext() {
  const context = React.useContext(StoreContext);
  if (!context) throw new Error("Must be used within StoreContext");
  return context;
}
function useFileUploadContext() {
  const context = React.useContext(FileUploadContext);
  if (!context) throw new Error("Must be used within FileUploadContext");
  return context;
}
function useStore(selector) {
  const store = useStoreContext();
  const lastValueRef = useLazyRef(() => null);
  const getSnapshot = React.useCallback(() => {
    const state = store.getState();
    const prevValue = lastValueRef.current;
    if (prevValue && prevValue.state === state) return prevValue.value;
    const nextValue = selector(state);
    lastValueRef.current = { value: nextValue, state };
    return nextValue;
  }, [store, selector, lastValueRef]);
  return React.useSyncExternalStore(store.subscribe, getSnapshot, getSnapshot);
}

function createStore(listeners, files, urlCache, invalid, onValueChange) {
  let state = { files, dragOver: false, invalid };
  function reducer(state, action) {
    switch (action.type) {
      case "ADD_FILES":
        for (const file of action.files) files.set(file, { file, progress: 0, status: "idle" });
        if (onValueChange) onValueChange(Array.from(files.values()).map(f => f.file));
        return { ...state, files };
      case "SET_FILES":
        const newFileSet = new Set(action.files);
        for (const existingFile of files.keys())
          if (!newFileSet.has(existingFile)) files.delete(existingFile);
        for (const file of action.files)
          if (!files.get(file)) files.set(file, { file, progress: 0, status: "idle" });
        return { ...state, files };
      case "SET_PROGRESS":
        if (files.get(action.file))
          files.set(action.file, { ...files.get(action.file), progress: action.progress, status: "uploading" });
        return { ...state, files };
      case "SET_SUCCESS":
        if (files.get(action.file))
          files.set(action.file, { ...files.get(action.file), progress: 100, status: "success" });
        return { ...state, files };
      case "SET_ERROR":
        if (files.get(action.file))
          files.set(action.file, { ...files.get(action.file), error: action.error, status: "error" });
        return { ...state, files };
      case "REMOVE_FILE":
        if (urlCache) {
          const cachedUrl = urlCache.get(action.file);
          if (cachedUrl) { URL.revokeObjectURL(cachedUrl); urlCache.delete(action.file); }
        }
        files.delete(action.file);
        if (onValueChange) onValueChange(Array.from(files.values()).map(f => f.file));
        return { ...state, files };
      case "SET_DRAG_OVER": return { ...state, dragOver: action.dragOver };
      case "SET_INVALID": return { ...state, invalid: action.invalid };
      case "CLEAR":
        if (urlCache) for (const file of files.keys()) {
          const cachedUrl = urlCache.get(file);
          if (cachedUrl) { URL.revokeObjectURL(cachedUrl); urlCache.delete(file); }
        }
        files.clear();
        if (onValueChange) onValueChange([]);
        return { ...state, files, invalid: false };
      default: return state;
    }
  }
  function getState() { return state; }
  function dispatch(action) { state = reducer(state, action); for (const l of listeners) l(); }
  function subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); }
  return { getState, dispatch, subscribe };
}

function FileUploadRoot(props) {
  const {
    value, defaultValue, onValueChange, onAccept, onFileAccept, onFileReject,
    onFileValidate, onUpload, accept, maxFiles, maxSize, label, name,
    asChild, disabled = false, invalid = false, multiple = false, required = false, children, className, ...rootProps
  } = props;

  const inputId = React.useId();
  const dropzoneId = React.useId();
  const listId = React.useId();
  const labelId = React.useId();
  const listeners = useLazyRef(() => new Set()).current;
  const files = useLazyRef(() => new Map()).current;
  const urlCache = useLazyRef(() => new WeakMap()).current;
  const inputRef = React.useRef(null);
  const isControlled = value !== undefined;
  const store = React.useMemo(() => createStore(listeners, files, urlCache, invalid, onValueChange), [listeners, files, invalid, onValueChange, urlCache]);
  const acceptTypes = React.useMemo(() => accept?.split(",").map(t => t.trim()) ?? null, [accept]);
  const onProgress = useLazyRef(() => { let frame = 0; return (file, progress) => { if (frame) return; frame = requestAnimationFrame(() => { frame = 0; store.dispatch({ type: "SET_PROGRESS", file, progress: Math.min(Math.max(0, progress), 100) }); }); }; }).current;

  React.useEffect(() => {
    if (isControlled) store.dispatch({ type: "SET_FILES", files: value });
    else if (defaultValue && defaultValue.length > 0 && !store.getState().files.size) store.dispatch({ type: "SET_FILES", files: defaultValue });
  }, [value, defaultValue, isControlled, store]);
  React.useEffect(() => { return () => { for (const file of files.keys()) { const cachedUrl = urlCache.get(file); if (cachedUrl) URL.revokeObjectURL(cachedUrl); } } }, [files, urlCache]);

  const onFilesUpload = React.useCallback(async (files) => {
    try {
      for (const file of files) store.dispatch({ type: "SET_PROGRESS", file, progress: 0 });
      if (onUpload) {
        await onUpload(files, {
          onProgress,
          onSuccess: (file) => { store.dispatch({ type: "SET_SUCCESS", file }); },
          onError: (file, error) => { store.dispatch({ type: "SET_ERROR", file, error: error.message ?? "Upload failed" }); }
        });
      } else {
        for (const file of files) store.dispatch({ type: "SET_SUCCESS", file });
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Upload failed";
      for (const file of files) store.dispatch({ type: "SET_ERROR", file, error: errorMessage });
    }
  }, [store, onUpload, onProgress]);
  const onFilesChange = React.useCallback((originalFiles) => {
    if (disabled) return;
    let filesToProcess = [...originalFiles];
    let invalid = false;
    if (maxFiles) {
      const currentCount = store.getState().files.size;
      const remainingSlotCount = Math.max(0, maxFiles - currentCount);
      if (remainingSlotCount < filesToProcess.length) {
        const rejectedFiles = filesToProcess.slice(remainingSlotCount);
        invalid = true;
        filesToProcess = filesToProcess.slice(0, remainingSlotCount);
        for (const file of rejectedFiles) {
          let rejectionMessage = `Maximum ${maxFiles} files allowed`;
          if (onFileValidate) {
            const validationMessage = onFileValidate(file);
            if (validationMessage) rejectionMessage = validationMessage;
          }
          onFileReject?.(file, rejectionMessage);
        }
      }
    }
    const acceptedFiles = [];
    const rejectedFiles = [];
    for (const file of filesToProcess) {
      let rejected = false;
      let rejectionMessage = "";
      if (onFileValidate) {
        const validationMessage = onFileValidate(file);
        if (validationMessage) {
          rejectionMessage = validationMessage;
          onFileReject?.(file, rejectionMessage);
          rejected = true;
          invalid = true;
          continue;
        }
      }
      if (acceptTypes) {
        const fileType = file.type;
        const fileExtension = `.${file.name.split(".").pop().toLowerCase()}`;
        const matches = acceptTypes.some((type) => {
          if (type === '*/*') return true;
          if (type.endsWith('/*')) return fileType.startsWith(type.slice(0, -1));
          if (type.startsWith('.')) return fileExtension === type.toLowerCase();
          return fileType === type;
        });
        if (!matches) {
          rejectionMessage = "File type not accepted";
          onFileReject?.(file, rejectionMessage);
          rejected = true;
          invalid = true;
        }
      }
      if (maxSize && file.size > maxSize) {
        rejectionMessage = "File too large";
        onFileReject?.(file, rejectionMessage);
        rejected = true;
        invalid = true;
      }
      if (!rejected) acceptedFiles.push(file);
      else rejectedFiles.push({ file, message: rejectionMessage });
    }
    if (invalid) {
      store.dispatch({ type: "SET_INVALID", invalid });
      setTimeout(() => { store.dispatch({ type: "SET_INVALID", invalid: false }); }, 2000);
    }
    if (acceptedFiles.length > 0) {
      store.dispatch({ type: "ADD_FILES", files: acceptedFiles });
      if (isControlled && onValueChange) {
        const currentFiles = Array.from(store.getState().files.values()).map(f => f.file);
        onValueChange([...currentFiles]);
      }
      if (onAccept) onAccept(acceptedFiles);
      for (const file of acceptedFiles) onFileAccept?.(file);
      if (onUpload) requestAnimationFrame(() => { onFilesUpload(acceptedFiles); });
    }
  }, [
    store, isControlled, onValueChange, onAccept, onFileAccept, onUpload, onFilesUpload,
    maxFiles, onFileValidate, onFileReject, acceptTypes, maxSize, disabled,
  ]);

  const onInputChange = React.useCallback((event) => {
    const files = Array.from(event.target.files ?? []);
    onFilesChange(files);
    event.target.value = "";
  }, [onFilesChange]);

  const contextValue = React.useMemo(() => ({
    dropzoneId, inputId, listId, labelId, disabled, inputRef, urlCache,
  }), [dropzoneId, inputId, listId, labelId, disabled, urlCache]);

  const RootPrimitive = asChild ? Slot : "div";
  return (
    <StoreContext.Provider value={store}>
      <FileUploadContext.Provider value={contextValue}>
        <RootPrimitive
          data-disabled={disabled ? "" : undefined}
          data-slot="file-upload"
          {...rootProps}
          className={cn("relative flex flex-col gap-2", className)}>
          {children}
          <input
            type="file"
            id={inputId}
            aria-labelledby={labelId}
            aria-describedby={dropzoneId}
            ref={inputRef}
            tabIndex={-1}
            accept={accept}
            name={name}
            className="sr-only"
            disabled={disabled}
            multiple={multiple}
            required={required}
            onChange={onInputChange} />
          <span id={labelId} className="sr-only">{label ?? "File upload"}</span>
        </RootPrimitive>
      </FileUploadContext.Provider>
    </StoreContext.Provider>
  );
}

function FileUploadDropzone(props) {
  const context = useFileUploadContext();
  const { asChild, ...rest } = props;
  const handleClick = (e) => {
    if (!context.disabled && context.inputRef.current) {
      context.inputRef.current.click();
    }
    if (props.onClick) props.onClick(e);
  };
  const DropzonePrimitive = asChild ? Slot : "div";
  return (
    <DropzonePrimitive
      tabIndex={0}
      role="button"
      onClick={handleClick}
      {...rest}
    />
  );
}

function FileUploadTrigger(props) {
  const context = useFileUploadContext();
  const { asChild, ...rest } = props;
  const handleClick = (e) => {
    if (!context.disabled && context.inputRef.current) {
      context.inputRef.current.click();
    }
    if (props.onClick) props.onClick(e);
  };
  const TriggerPrimitive = asChild ? Slot : "button";
  return (
    <TriggerPrimitive
      type="button"
      onClick={handleClick}
      {...rest}
    />
  );
}

function FileUploadList(props) {
  const fileStates = useStore(state => Array.from(state.files.values()));
  return (
    <div {...props}>
      {fileStates.map((fileState, idx) => (
        <FileUploadItem key={idx} value={fileState.file}>
          <FileUploadItemPreview file={fileState.file} />
          <FileUploadItemMetadata file={fileState.file} />
          <FileUploadItemDelete file={fileState.file} />
        </FileUploadItem>
      ))}
    </div>
  );
}

function FileUploadItem({ children }) {
  return <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>{children}</div>;
}

function FileUploadItemPreview({ file }) {
  if (file && file.type && file.type.startsWith("image/")) {
    const [url, setUrl] = React.useState("");
    React.useEffect(() => {
      if (!file) return;
      const objectUrl = URL.createObjectURL(file);
      setUrl(objectUrl);
      return () => URL.revokeObjectURL(objectUrl);
    }, [file]);
    return <img src={url} alt={file.name} style={{ width: 60, height: 60, objectFit: "cover", borderRadius: 8 }} />;
  }
  return <span>No preview</span>;
}

function FileUploadItemMetadata({ file }) {
  if (!file) return null;
  return (
    <div>
      <div>{file.name}</div>
      <div style={{ fontSize: 12, color: "#888" }}>{(file.size / 1024).toFixed(1)} KB</div>
    </div>
  );
}

function FileUploadItemDelete({ file }) {
  const store = useStoreContext();
  const handleDelete = () => {
    store.dispatch({ type: "REMOVE_FILE", file });
  };
  return (
    <button type="button" onClick={handleDelete} style={{ marginLeft: 12 }}>
      Delete
    </button>
  );
}

function FileUploadItemProgress() { return null; }
function FileUploadClear(props) { return <button type="button" {...props} />; }

export {
  FileUploadRoot as FileUpload,
  FileUploadDropzone,
  FileUploadTrigger,
  FileUploadList,
  FileUploadItem,
  FileUploadItemPreview,
  FileUploadItemMetadata,
  FileUploadItemProgress,
  FileUploadItemDelete,
  FileUploadClear,
  FileUploadRoot as Root,
  FileUploadDropzone as Dropzone,
  FileUploadTrigger as Trigger,
  FileUploadList as List,
  FileUploadItem as Item,
  FileUploadItemPreview as ItemPreview,
  FileUploadItemMetadata as ItemMetadata,
  FileUploadItemProgress as ItemProgress,
  FileUploadItemDelete as ItemDelete,
  FileUploadClear as Clear,
  useStore as useFileUpload,
};