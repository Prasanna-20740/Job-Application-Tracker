
import { useEffect, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { FileText, Upload, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import {
  uploadResume,
  deleteResume,
} from '../../services/applicationService';

const MAX_FILE_SIZE = 5 * 1024 * 1024;

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getFileName(path) {
  if (!path) return '';
  return path.split(/[\\/]/).pop();
}

export default function ResumeUpload({
  applicationId,
  resumePath,
}) {
  const [uploadedFile, setUploadedFile] = useState(
    resumePath
      ? { name: getFileName(resumePath), size: null }
      : null,
  );

  const [progress, setProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setUploadedFile(
        resumePath
          ? { name: getFileName(resumePath), size: null }
          : null,
      );
    }, 0);
    return () => clearTimeout(timer);
  }, [resumePath]);

  async function handleDrop(acceptedFiles) {
    const file = acceptedFiles[0];

    if (!file) return;

    try {
      setIsUploading(true);
      setProgress(0);

      await uploadResume(
        applicationId,
        file,
        (event) => {
          if (event.total) {
            setProgress(
              Math.round((event.loaded * 100) / event.total),
            );
          }
        },
      );

      setUploadedFile({
        name: file.name,
        size: file.size,
      });

      toast.success('Resume uploaded successfully');
    } catch (error) {
      const message =
        error.response?.data?.error ||
        'Resume upload failed';

      toast.error(message);
    } finally {
      setIsUploading(false);
    }
  }

  async function handleDelete() {
    const confirmed = window.confirm(
      'Are you sure you want to delete this resume?',
    );

    if (!confirmed) return;

    try {
      setIsDeleting(true);

      await deleteResume(applicationId);

      setUploadedFile(null);
      setProgress(0);

      toast.success('Resume deleted successfully');
    } catch (error) {
      const message =
        error.response?.data?.error ||
        'Failed to delete resume';

      toast.error(message);
    } finally {
      setIsDeleting(false);
    }
  }

  const {
    getRootProps,
    getInputProps,
    isDragActive,
    fileRejections,
  } = useDropzone({
    onDrop: handleDrop,
    accept: {
      'application/pdf': ['.pdf'],
    },
    maxFiles: 1,
    maxSize: MAX_FILE_SIZE,
    multiple: false,
    disabled: isUploading || isDeleting,
  });

  return (
    <div className="w-full min-w-0 space-y-3">

      {/* Show upload box only when no resume is uploaded */}
      {!uploadedFile && (
        <div
          {...getRootProps()}
          className={`w-full min-w-0 cursor-pointer rounded-lg border-2 border-dashed p-3 text-center transition-colors ${
            isDragActive
              ? 'border-primary bg-primary/5'
              : 'border-border hover:border-primary'
          } ${
            isUploading || isDeleting
              ? 'cursor-not-allowed opacity-50'
              : ''
          }`}
        >
          <input {...getInputProps()} />

          <Upload className="mx-auto mb-2 size-6 text-muted-foreground" />

          <p className="whitespace-normal break-words text-xs font-medium sm:text-sm">
            {isDragActive
              ? 'Drop your PDF here'
              : 'Upload PDF or click to browse'}
          </p>

          <p className="mt-1 text-xs text-muted-foreground">
            PDF only · Maximum 5 MB
          </p>
        </div>
      )}

      {/* File validation errors */}
      {fileRejections.length > 0 && (
        <p className="text-xs text-destructive">
          {fileRejections[0].errors[0].code === 'file-too-large'
            ? 'File size must be below 5 MB'
            : 'Only PDF files are allowed'}
        </p>
      )}

      {/* Upload progress */}
      {isUploading && (
        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <span>Uploading resume...</span>
            <span>{progress}%</span>
          </div>

          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Show uploaded resume instead of upload box */}
      {uploadedFile && (
        <div className="flex w-full min-w-0 items-center justify-between gap-3 rounded-lg border bg-muted/30 p-3">

          <div className="flex min-w-0 flex-1 items-center gap-2">
            <FileText className="size-5 shrink-0 text-primary" />

            <div className="min-w-0">
              <p className="truncate text-sm font-medium">
                {uploadedFile.name}
              </p>

              <p className="truncate text-xs text-muted-foreground">
                {uploadedFile.size !== null
                  ? formatFileSize(uploadedFile.size)
                  : 'Uploaded'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDelete}
            disabled={isDeleting || isUploading}
            aria-label="Delete resume"
            title="Delete resume"
            className="shrink-0 rounded-md p-2 text-destructive hover:bg-destructive/10 disabled:opacity-50"
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      )}

      {/* Delete progress */}
      {isDeleting && (
        <p className="text-xs text-muted-foreground">
          Deleting resume...
        </p>
      )}
    </div>
  );
}
