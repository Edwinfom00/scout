"use client"

import { generateReactHelpers, generateUploadButton, generateUploadDropzone } from "@uploadthing/react"
import type { UploadRouter } from "@/app/api/uploadthing/file-router"

export const UPLOAD_ROUTE_URL = "/api/uploadthing"

export const UploadButton = generateUploadButton<UploadRouter>({ url: UPLOAD_ROUTE_URL })

export const UploadDropzone = generateUploadDropzone<UploadRouter>({ url: UPLOAD_ROUTE_URL })

export const { useUploadThing, uploadFiles } = generateReactHelpers<UploadRouter>({ url: UPLOAD_ROUTE_URL })
