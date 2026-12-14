import axiosClient from "@/lib/axios-client";
import type { ApiResponse, PageResponse } from "@/types/api.type";
import type {
  CreateStorageUploadRequest,
  CreateStorageUploadResponse,
  StorageObjectResponse,
  StorageUrlResponse,
} from "@/types/storage.type";

const USER_AVATAR_REFERENCE_TYPE = "USER";
const USER_AVATAR_PURPOSE = "USER_AVATAR";
const READY_STATUS = "READY";

const storageService = {
  async uploadUserAvatar(file: File, userId: string): Promise<string> {
    return upload(file, {
      fileName: file.name,
      contentType: file.type,
      size: file.size,
      purpose: USER_AVATAR_PURPOSE,
      visibility: "PUBLIC",
      referenceType: USER_AVATAR_REFERENCE_TYPE,
      referenceId: userId,
    });
  },

  async uploadNewsImage(file: File): Promise<string> {
    return upload(
      file,
      { fileName: file.name, contentType: file.type, size: file.size },
      "/api/v1/admin/news/media",
    );
  },

  async listUserAvatars(
    userId: string,
    page = 1,
    size = 20,
  ): Promise<StorageObjectResponse[]> {
    const response = await axiosClient.get<PageResponse<StorageObjectResponse>>(
      "/api/v1/storage",
      {
        params: {
          referenceType: USER_AVATAR_REFERENCE_TYPE,
          referenceId: userId,
          purpose: USER_AVATAR_PURPOSE,
          status: READY_STATUS,
          page,
          size,
        },
      },
    );
    return response.data.result;
  },

  async uploadContractDocx(file: File): Promise<string> {
    const contentType =
      file.type ||
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    return upload(file, {
      fileName: file.name,
      contentType,
      size: file.size,
      purpose: "CONTRACT_DOCUMENT",
      visibility: "PRIVATE",
      referenceType: "CONTRACT_TEMPLATE",
    });
  },

  async getViewUrl(storageId: string): Promise<string> {
    const response = await axiosClient.get<ApiResponse<StorageUrlResponse>>(
      `/api/v1/storage/${storageId}/view-url`,
    );
    return response.data.result.url;
  },

  /** Admin view of another user's file (needs STORAGE_VIEW); own files keep getViewUrl. */
  async previewEvidence(storageId: string, signal: AbortSignal): Promise<Blob> {
    const response = await axiosClient.get<Blob>(
      `/api/v1/admin/storage/${encodeURIComponent(storageId)}/preview`,
      { responseType: "blob", signal, timeout: 60000 },
    );
    return response.data;
  },
};

async function upload(
  file: File,
  request:
    | CreateStorageUploadRequest
    | Pick<CreateStorageUploadRequest, "fileName" | "contentType" | "size">,
  basePath = "/api/v1/storage",
): Promise<string> {
  const { data } = await axiosClient.post<
    ApiResponse<CreateStorageUploadResponse>
  >(`${basePath}/uploads`, request);
  const { storageId, uploadUrl } = data.result;

  const s3Response = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": file.type },
    body: file,
  });
  if (!s3Response.ok)
    throw new Error(`Không thể tải ảnh lên S3 (${s3Response.status}).`);

  await axiosClient.post<ApiResponse<unknown>>(
    `${basePath}/${storageId}/complete`,
    {},
  );
  return storageId;
}

export default storageService;
