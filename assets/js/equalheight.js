$.fn.equalHeights = function() {
	var top = 0;
	var randomClass = ( 'eH' + Math.random() ).replace('.','');
	$(this).each( function() {
		var distanceFromTop = $(this).offset().top;
		if ( distanceFromTop > top ) {
			$('.' + randomClass).removeClass(randomClass);
			top = distanceFromTop;
		}
		$(this).addClass(randomClass);
		$(this).outerHeight('auto');
		var newHeight = (Math.max.apply(null, $('.' + randomClass).map( function() {
			return $(this).outerHeight();
		}).get()));
		$('.' + randomClass).outerHeight(newHeight);
	}).removeClass(randomClass);
};
$(window ).on("load", function() {
    $('.class-name').equalHeights();
});
$(window ).resize(function() {
    $('.class-name').equalHeights();
});
$(document).ready(function(){
    $('.class-name').equalHeights();
});
