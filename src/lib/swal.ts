"use client";

async function getSwal() {
  const mod = await import("sweetalert2");
  return mod.default;
}

export async function showSuccessToast(title: string, text?: string) {
  const Swal = await getSwal();
  return Swal.fire({
    toast: true,
    position: "top-end",
    showConfirmButton: false,
    timer: 3200,
    timerProgressBar: true,
    icon: "success",
    title,
    text,
    didOpen: (toast) => {
      toast.onmouseenter = Swal.stopTimer;
      toast.onmouseleave = Swal.resumeTimer;
    },
  });
}

export async function showErrorAlert(title: string, text?: string) {
  const Swal = await getSwal();
  return Swal.fire({
    icon: "error",
    title,
    text,
    confirmButtonColor: "#0f172a",
  });
}

export async function showSuccessAlert(title: string, text?: string) {
  const Swal = await getSwal();
  return Swal.fire({
    icon: "success",
    title,
    text,
    confirmButtonColor: "#f3ae0f",
    confirmButtonText: "OK",
  });
}

export async function showConfirmDialog(options: {
  title: string;
  text: string;
  confirmText?: string;
  danger?: boolean;
}): Promise<boolean> {
  const Swal = await getSwal();
  const result = await Swal.fire({
    icon: "warning",
    title: options.title,
    text: options.text,
    showCancelButton: true,
    confirmButtonText: options.confirmText || "Confirm",
    cancelButtonText: "Cancel",
    confirmButtonColor: options.danger ? "#b91c1c" : "#0f172a",
    cancelButtonColor: "#64748b",
    reverseButtons: true,
  });
  return result.isConfirmed;
}
