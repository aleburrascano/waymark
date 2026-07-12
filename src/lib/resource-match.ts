export function matchesResource(resource: string, filePath: string): boolean {
  if (resource.endsWith('/')) {
    return filePath.startsWith(resource);
  }
  return resource === filePath;
}
