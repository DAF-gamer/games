#!/usr/bin/perl
# Copies src/keep-playing.js inline into the <head> of every page, between <!--fsa--> and <!--/fsa--> (replacing the old copy).
# Run from the repo root after editing keep-playing.js:  perl src/keep-playing.pl && perl src/build.pl
# Prop Pilot gets it in src/prop_pilot.src.html, so build.pl must run afterwards to update prop-pilot.html.
use strict; use warnings;
my $dir=__FILE__=~m{^(.*)/}?$1:'.';
open my $J,'<:raw',"$dir/keep-playing.js" or die "no keep-playing.js: $!"; my $js=do{local $/;<$J>}; close $J;
die "keep-playing.js must not contain </script" if $js=~m{</script}i;
$js=~s/^[ \t]*\/\/[^\n]*\n//mg;   # drop full-line comments
my %pages=('index.html'=>'home','hellhall.html'=>'hellhall','lookalikes.html'=>'lookalikes','high-command.html'=>'high-command',
  'fourth-and-goal.html'=>'fourth-and-goal','sled-rush.html'=>'sled-rush','getaway-city.html'=>'getaway-city','src/prop_pilot.src.html'=>'prop-pilot');
for my $f (sort keys %pages){
  my $p="$dir/../$f"; open my $F,'<:raw',$p or die "$p: $!"; my $s=do{local $/;<$F>}; close $F;
  my $blk=qq{<!--fsa--><script data-game="$pages{$f}">\n$js</script><!--/fsa-->};
  $s=~s{<!--fsa-->.*?<!--/fsa-->\n?}{}s;
  $s=~s{</head>}{$blk\n</head>} or die "$f: no </head>";
  open my $O,'>:raw',$p or die; print $O $s; close $O; print "keep-playing kit -> $f\n";
}
