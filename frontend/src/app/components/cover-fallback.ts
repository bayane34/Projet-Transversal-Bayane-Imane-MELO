import { Directive, ElementRef, inject } from '@angular/core';

@Directive({ selector: 'img[appCover]', host: { '(error)': 'fallback()' } })
export class CoverFallback {
  private image = inject<ElementRef<HTMLImageElement>>(ElementRef);

  fallback() {
    const image = this.image.nativeElement;
    if (image.getAttribute('src') !== '/disque.png') {
      image.src = '/disque.png';
      image.alt = 'Pochette indisponible';
    }
  }
}
