import { TextureLoader } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

// In the single-file version the model is a data: URL. Some file previews forbid fetching anything,
// so decode it ourselves and load the textures as ordinary images.
export class AvatarLoader extends GLTFLoader {
  constructor(manager) {
    super(manager)
    this.register((parser) => {
      parser.textureLoader = new TextureLoader(parser.options.manager)
      return { name: 'textures-as-images' }
    })
  }

  load(url, onLoad, onProgress, onError) {
    if (!url.startsWith('data:')) return super.load(url, onLoad, onProgress, onError)
    try {
      const bytes = Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), (c) => c.charCodeAt(0))
      this.parse(bytes.buffer, '', onLoad, onError)
    } catch (error) {
      onError?.(error)
    }
  }
}
