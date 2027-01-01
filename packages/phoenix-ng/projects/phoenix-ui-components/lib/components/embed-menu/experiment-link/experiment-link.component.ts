import { Component, type OnInit } from '@angular/core';

@Component({
  standalone: false,
  selector: 'app-experiment-link',
  templateUrl: './experiment-link.component.html',
  styleUrls: ['./experiment-link.component.scss'],
})
export class ExperimentLinkComponent implements OnInit {
  private experimentLink: string;

  ngOnInit() {
    // we just want to remove the "&embed=true" instruction here.
    const url = new URL(window.location.href);
    url.searchParams.delete('embed');
    // Hash-routed URLs (e.g. /#/atlas?embed=true) carry the query string
    // inside the hash, where searchParams cannot see it.
    const hashQueryIndex = url.hash.indexOf('?');
    if (hashQueryIndex !== -1) {
      const hashParams = new URLSearchParams(
        url.hash.slice(hashQueryIndex + 1),
      );
      hashParams.delete('embed');
      const remainingHashParams = hashParams.toString();
      url.hash =
        url.hash.slice(0, hashQueryIndex) +
        (remainingHashParams ? `?${remainingHashParams}` : '');
    }
    this.experimentLink = url.toString();
  }

  goToExperiment() {
    window.open(this.experimentLink, '_blank');
  }
}
