// Partes da File System Access API (Chrome e Edge) que ainda não estão na lib DOM do TypeScript.

interface PermissaoDeArquivo {
  mode?: 'read' | 'readwrite'
}

interface FileSystemHandle {
  queryPermission(descritor?: PermissaoDeArquivo): Promise<PermissionState>
  requestPermission(descritor?: PermissaoDeArquivo): Promise<PermissionState>
}

interface Window {
  showDirectoryPicker?(opcoes?: {
    id?: string
    mode?: 'read' | 'readwrite'
    startIn?: 'documents' | 'desktop' | 'downloads' | FileSystemHandle
  }): Promise<FileSystemDirectoryHandle>
}
