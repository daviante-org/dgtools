import { describe, expect, it } from 'vitest';
import { getMimeTypeFromBase64, getMimeTypeFromExtension, previewImageFromBase64, sanitizeDownloadFileName } from './downloadBase64';

describe('downloadBase64', () => {
  describe('getMimeTypeFromBase64', () => {
    it('when the base64 string has a data URI, it returns the mime type', () => {
      expect(getMimeTypeFromBase64({ base64String: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAUA' })).to.deep.equal({ mimeType: 'image/png' });
      expect(getMimeTypeFromBase64({ base64String: 'data:image/jpg;base64,iVBORw0KGgoAAAANSUhEUgAAAAUA' })).to.deep.equal({ mimeType: 'image/jpg' });
    });

    it('rejects unanchored javascript: URIs masquerading as data:;base64', () => {
      expect(getMimeTypeFromBase64({ base64String: 'javascript:alert(1)//data:image/png;base64,iVBORw0KGgo' })).to.deep.equal({ mimeType: undefined });
      expect(() => previewImageFromBase64('javascript:alert(1)//data:image/png;base64,iVBORw0KGgo')).toThrow();
    });

    it('resolves MIME types from extensions accurately and sanitizes filenames', () => {
      expect(getMimeTypeFromExtension('txt')).toBe('text/plain');
      expect(sanitizeDownloadFileName('../../evil\u202Efile', '.png')).toBe('evilfile.png');
    });

    it('when the base64 string has no data URI, it try to infer the mime type from the signature', () => {
      // https://en.wikipedia.org/wiki/List_of_file_signatures

      // PNG
      expect(getMimeTypeFromBase64({ base64String: 'iVBORw0KGgoAAAANSUhEUgAAAAUA' })).to.deep.equal({ mimeType: 'image/png' });

      // GIF
      expect(getMimeTypeFromBase64({ base64String: 'R0lGODdh' })).to.deep.equal({ mimeType: 'image/gif' });
      expect(getMimeTypeFromBase64({ base64String: 'R0lGODlh' })).to.deep.equal({ mimeType: 'image/gif' });

      // JPG
      expect(getMimeTypeFromBase64({ base64String: '/9j/' })).to.deep.equal({ mimeType: 'image/jpg' });

      // PDF
      expect(getMimeTypeFromBase64({ base64String: 'JVBERi0' })).to.deep.equal({ mimeType: 'application/pdf' });
    });

    it('when the base64 string has no data URI and no signature, it returns an undefined mimeType', () => {
      expect(getMimeTypeFromBase64({ base64String: 'JVBERi' })).to.deep.equal({ mimeType: undefined });
    });
  });
});
