"""The printed facts of each season beyond the bracket: the final's place and crowd, the top scorer, the season's story
and its hook. Every line carries its source; a value two publishers disagree on is left out, never averaged.

Sources: RSSSF "Champions League Finals 1956-2025" (rsssf.org/ec/ec1stats.html); Wikipedia season pages and
"European Cup and UEFA Champions League top scorers by season" (excl. qualifying); historicalkits.co.uk final notes.
"""

SEASONS = {
    1955: dict(
        final=dict(city='Paris', ground='Parc des Princes', crowd='38,000', date='13 June 1956'),
        scorer=dict(name='Miloš Milutinović', club='Partizan Belgrade', goals=8),
        hook=('THE FIRST EUROPEAN CUP EVER.', '16 clubs. One cup. Find yours.'),
        story=('THE VERY FIRST ONE', 'Real Madrid were 2–0 down after ten minutes of the first final — and won it 4–3.'),
        src='RSSSF ec1stats; Wikipedia 1955–56 European Cup; historicalkits.co.uk',
    ),
    1956: dict(
        final=dict(city='Madrid', ground='Santiago Bernabéu', crowd='124,000', date='30 May 1957'),
        scorer=dict(name='Dennis Viollet', club='Manchester United', goals=9),
        hook=('ONE CLUB SCORED 10 IN A SINGLE NIGHT.', 'Can you spot them before the end?'),
        story=('A FINAL AT HOME', 'The first final won by a club in its own stadium — 124,000 inside the Bernabéu.'),
        src='RSSSF ec1stats; Wikipedia 1957 European Cup final; Wikipedia top scorers by season',
    ),
    1957: dict(
        final=dict(city='Brussels', ground='Heysel', crowd='67,000', date='28 May 1958'),
        scorer=dict(name='Alfredo Di Stéfano', club='Real Madrid', goals=10),
        hook=('THEY HAD WON IT TWICE.', 'Pause now — who stops them?'),
        story=('AFTER MUNICH', 'Eight Manchester United players died in the Munich air crash. The club still played the semi-final.'),
        src='RSSSF ec1stats; Wikipedia 1957–58 European Cup; Wikipedia Munich air disaster',
    ),
    1958: dict(
        final=dict(city='Stuttgart', ground='Neckarstadion', crowd=None, date='3 June 1959'),
        scorer=dict(name='Just Fontaine', club='Stade de Reims', goals=10),
        hook=('HE SCORED 13 AT A WORLD CUP.', 'Did he win this one?'),
        story=('THE MADRID DERBY', 'Real and Atlético met in the semi-final. It took a replay in Zaragoza to split them.'),
        src='RSSSF ec1stats (crowd 80,000) v Wikipedia (72,000): crowd left out; Wikipedia 1958–59 European Cup',
    ),
    1959: dict(
        final=dict(city='Glasgow', ground='Hampden Park', crowd=None, date='18 May 1960'),
        scorer=dict(name='Ferenc Puskás', club='Real Madrid', goals=12),
        hook=('10 GOALS IN ONE FINAL.', 'Still the record. Watch who scored them.'),
        story=('THE GREATEST FINAL?', 'Puskás four, Di Stéfano three, a record crowd at Hampden. Five finals, five cups.'),
        src='RSSSF ec1stats (135,000) v Wikipedia (127,621): crowd left out; Wikipedia 1959–60 European Cup',
    ),
}

DECADES = {
    1950: dict(
        title='THE 1950s',
        hook=('FIVE SEASONS.', 'ONE CLUB WON EVERY SINGLE ONE.'),
        records=[
            ('Di Stéfano scored in all five finals', 'Wikipedia: European Cup finals'),
            ('Highest-scoring final: 7–3, Glasgow 1960', 'RSSSF ec1stats'),
            ('Biggest night: Manchester United 10–0 Anderlecht, 1956', 'engsoccerdata champs.csv'),
        ],
    ),
}
