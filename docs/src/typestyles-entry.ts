/**
 * Side-effect entry for typestyles build-time CSS extraction (`mode: 'build'`).
 * Import every module that registers typestyles used by this site.
 */
import './theme';
import './styles';
import './demos/components-variants';
import './demos/theming-light-dark';
import '@var-ui/core/styles';
import '@var-ui/docs/styles';
