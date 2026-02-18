// JScript File
//Initialize angularjs River Module
angular.module('River', ['ngSanitize', 'ngAnimate'])
    .value('baseUrl', '/api/')
    .directive('postcodeLookup', function ($http, baseUrl) {
        function link(scope, element, attrs, controller) {
            scope.foundAddresses = [];
            scope.postcodeSearch = postcodeSearch;
            scope.changeAddress = changeAddress;

            function postcodeSearch() {
                var postcode = scope.searchPostcode.toUpperCase();

                if (!validate(postcode)) {
                    alert('Invalid postcode');
                    return;
                }

                $http.get(baseUrl + 'address/' + postcode)
                    .then(function (data) {
                        scope.foundAddresses.length = 0;
                        angular.extend(scope.foundAddresses, data.data);

                        angular.forEach(scope.foundAddresses, function (item) {
                            item.display = item.line_1 + ' ' + item.line_2 + ' ' + item.line_3
                        });
                    }, function () {
                        alert('Didn\'t find your postcode, try again later');
                    });
            }

            function changeAddress() {
                var val = scope.selectedAddress;
                if (val) {

                    if (!scope.addressDetail) {
                        scope.addressDetail = {};
                    }
                    scope.addressDetail.AddressDisplay = val.display;
                    scope.addressDetail.Address1 = val.line_1;
                    scope.addressDetail.Address2 = val.line_2;
                    scope.addressDetail.Address3 = val.line_3;
                    scope.addressDetail.AddressTown = val.post_town;
                    scope.addressDetail.AddressCounty = val.county;
                    scope.addressDetail.AddressCountry = val.country;
                    scope.addressDetail.AddressPostcode = val.postcode;
                    scope.addressDetail.AddressPostcodeInward = val.postcode_inward;
                    scope.addressDetail.AddressPostcodeOutward = val.postcode_outward;
                    scope.foundAddresses.length = 0;
                    scope.searchPostcode = '';
                }
            }

            function validate(data) {
                var postcodeRegex = /^(GIR ?0AA|[A-PR-UWYZ]([0-9]{1,2}|([A-HK-Y][0-9]([0-9ABEHMNPRV-Y])?)|[0-9][A-HJKPS-UW]) ?[0-9][ABD-HJLNP-UW-Z]{2})$/;
                if (postcodeRegex.test(data)) {
                    return true;
                }
                return false;
            }
        }

        return {
            restrict: 'E',
            template: '<div><input type="text" ng-model="searchPostcode" placeholder="Enter postcode" /><a class="button" ng-click="postcodeSearch()">Lookup Postcode</a></div><select ng-hide="foundAddresses.length === 0" ng-options="address as address.display for address in foundAddresses" ng-change="changeAddress()" ng-model="selectedAddress"><option value="" disabled selected>Choose your address</option></select>',
            scope: {
                addressDetail: '='
            },
            link: link
        };
    })
    .directive('googleplace', function () {
        return {
            require: 'ngModel',
            scope: {
                ngModel: '=',
                options: '=?',
                details: '=?'
            },
            link: function (scope, element, attrs, controller) {
                //options for autocomplete
                var opts;
                var watchEnter = false;
                //convert options provided to opts
                var initOpts = function () {

                    opts = {};
                    if (scope.options) {

                        if (scope.options.watchEnter !== true) {
                            watchEnter = false;
                        } else {
                            watchEnter = true;
                        }

                        if (scope.options.types) {
                            opts.types = [];
                            opts.types.push(scope.options.types);
                            scope.gPlace.setTypes(opts.types);
                        } else {
                            scope.gPlace.setTypes([]);
                        }

                        if (scope.options.bounds) {
                            opts.bounds = scope.options.bounds;
                            scope.gPlace.setBounds(opts.bounds);
                        } else {
                            scope.gPlace.setBounds(null);
                        }

                        opts.componentRestrictions = {};
                        if (scope.options.country) {
                            opts.componentRestrictions.country = scope.options.country;
                        } else {
                            opts.componentRestrictions.country = 'United Kingdom';
                        }
                        scope.gPlace.setComponentRestrictions(opts.componentRestrictions);
                    }
                };

                if (scope.gPlace === undefined) {
                    scope.gPlace = new google.maps.places.Autocomplete(element[0], {});
                }
                google.maps.event.addListener(scope.gPlace, 'place_changed', function () {
                    var result = scope.gPlace.getPlace();
                    if (result !== undefined) {
                        if (result.address_components !== undefined) {
                            scope.$apply(function () {
                                scope.details = result;
                                controller.$setViewValue(element.val());
                            });
                        }
                        else {
                            if (watchEnter) {
                                getPlace(result);
                            }
                        }
                    }
                });

                //function to get retrieve the autocompletes first result using the AutocompleteService 
                var getPlace = function (result) {
                    var autocompleteService = new google.maps.places.AutocompleteService();
                    if (result.name.length > 0) {
                        autocompleteService.getPlacePredictions(
                            {
                                input: result.name,
                                offset: result.name.length
                            },
                            function listentoresult(list, status) {
                                if (list === null || list.length === 0) {

                                    scope.$apply(function () {
                                        scope.details = null;
                                    });

                                } else {
                                    var placesService = new google.maps.places.PlacesService(element[0]);
                                    placesService.getDetails(
                                        { 'reference': list[0].reference },
                                        function detailsresult(detailsResult, placesServiceStatus) {

                                            if (placesServiceStatus === google.maps.GeocoderStatus.OK) {
                                                scope.$apply(function () {

                                                    controller.$setViewValue(detailsResult.formatted_address);
                                                    element.val(detailsResult.formatted_address);

                                                    scope.details = detailsResult;

                                                    //on focusout the value reverts, need to set it again.
                                                    var watchFocusOut = element.on('focusout', function (event) {
                                                        element.val(detailsResult.formatted_address);
                                                        element.unbind('focusout')
                                                    })

                                                });
                                            }
                                        }
                                    );
                                }
                            });
                    }
                }

                controller.$render = function () {
                    var location = controller.$viewValue;
                    element.val(location);
                };

                //watch options provided to directive
                scope.watchOptions = function () {
                    return scope.options
                };
                scope.$watch(scope.watchOptions, function () {
                    initOpts()
                }, true);

            }
        };
    })
    .directive('wordLimit', function () {
        function link(scope, element, attrs, controller) {
            element.data('old-value', element.val());

            // on blur, update the value in scope
            element.bind('propertychange keyup paste', function (blurEvent) {

                var wordCount = element.val().match(/\S+/g).length;
                if (wordCount > scope.limit) {
                    var regex = new RegExp("(([^\\s]+\\s\\s*){" + scope.limit + "})(.*)", "g");
                    var str2 = regex.exec(element.val());
                    element.val(str2[1].trim());
                    scope.message = "Word limit of " + scope.limit + " exceeded";
                    return;
                }

            });
        }

        return {
            restrict: 'A',
            template: '',
            scope: {
                limit: '=',
                message: '='
            },
            link: link
        };
    })
    .directive('pressEnter', function () {
        return function (scope, element, attrs) {
            element.bind("keydown keypress", function (event) {
                if (event.which === 13) {
                    scope.$apply(function () {
                        scope.$eval(attrs.pressEnter);
                    });
                    event.preventDefault();
                }
            });
        };
    })
    .directive('rangeSpinner', function () {
        return {
            restrict: 'AE',
            scope: {
                rangeMin: "@",
                rangeStep: "@",
                rangeMax: "@",
                rangeDefaultValue: "@",
                acceptDecimal: "@",
                rangeModel: "=",
                nameOfField: "@",
                idOfField: "@",
                valueChanged: '&',
                rangeDecimalPrecision: "@"
            },
            templateUrl: 'tmpl/rangeSpinner.html',
            controller: function ($scope, $element, $attrs) {

                //Initializing minRange, step and maxRange with default Value if not provided.
                $scope.minRange = +(angular.isDefined($attrs.rangeMin) ? $attrs.rangeMin : 0);
                $scope.step = +(angular.isDefined($attrs.rangeStep) ? $attrs.rangeStep : 0);
                $scope.maxRange = +(angular.isDefined($attrs.rangeMax) ? $attrs.rangeMax : 100);
                $scope.rangeDecPrec = +(angular.isDefined($attrs.rangeDecimalPrecision) ? $attrs.rangeDecimalPrecision : 1);

                //Initializing rangeModel with default Value if supplied rangeDefaultValue is not between minRange and maxRange.
                if (isNaN($scope.rangeModel) && angular.isDefined($scope.rangeDefaultValue) && !isNaN($scope.rangeDefaultValue)) {
                    var rangeDefaultVal = parseFloat($scope.rangeDefaultValue);
                    if (rangeDefaultVal >= $scope.minRange && rangeDefaultVal <= $scope.maxRange) {
                        $scope.rangeModel = parseFloat($scope.rangeDefaultValue).toFixed($scope.rangeDecPrec);
                    } else {
                        $scope.rangeModel = parseFloat($scope.minRange).toFixed($scope.rangeDecPrec);
                    }
                }

                //Plus Button Method
                $scope.rangePlusFunc = function () {
                    if (angular.isUndefined($scope.rangeModel) || isNaN($scope.rangeModel) || $scope.rangeModel === "") {
                        $scope.rangeModel = $scope.minRange;
                    } else {
                        if ($scope.rangeModel < $scope.maxRange) {
                            if ($scope.acceptDecimal === 'true') {
                                $scope.rangeModel = (parseFloat(parseFloat($scope.rangeModel) + parseFloat($scope.step))).toFixed($scope.rangeDecPrec);
                            } else {
                                $scope.rangeModel = (parseInt(parseInt($scope.rangeModel) + parseInt($scope.step)));
                            }
                        }
                    }
                };

                //Minus Button Method
                $scope.rangeMinusFunc = function () {
                    if (angular.isUndefined($scope.rangeModel) || isNaN($scope.rangeModel) || $scope.rangeModel === "") {
                        $scope.rangeModel = $scope.minRange;
                    } else {
                        if ($scope.rangeModel > $scope.minRange) {
                            if ($scope.acceptDecimal === 'true') {
                                $scope.rangeModel = (parseFloat(parseFloat($scope.rangeModel) - parseFloat($scope.step))).toFixed($scope.rangeDecPrec);
                            } else {
                                $scope.rangeModel = (parseInt(parseInt($scope.rangeModel) - parseInt($scope.step)));
                            }
                        }
                    }
                };

                //For Direct Editing
                $scope.$watch(function () {
                    return $scope.rangeModel;
                }, function (newvalue, oldvalue) {

                    if (angular.isDefined($scope.rangeModel)) {
                        if (!isNaN($scope.rangeModel)) {
                            if ($scope.rangeModel > $scope.maxRange) {
                                $scope.rangeModel = $scope.maxRange;
                            } else if ($scope.rangeModel < $scope.minRange) {
                                $scope.rangeModel = $scope.minRange;
                            } else {

                                if ($scope.acceptDecimal === 'true') {
                                    var precision = String($scope.rangeModel).split(".");
                                    if (precision.length > 1 && precision[1].length > $scope.rangeDecPrec) {
                                        $scope.rangeModel = (parseFloat($scope.rangeModel)).toFixed($scope.rangeDecPrec);
                                    }
                                } else {
                                    $scope.rangeModel = parseInt($scope.rangeModel);
                                }
                            }
                        } else {
                            $scope.rangeModel = oldvalue;
                        }
                        if (oldvalue && newvalue && Number(oldvalue) !== Number(newvalue)) {
                            $scope.valueChanged();
                        }
                    }
                }, true);

            }
        };
    })
    .config(function ($locationProvider) {
        $locationProvider.html5Mode({
            requireBase: false,
            rewriteLinks: false,
            enabled: false
        });
    })
    .run(['$templateCache', function ($templateCache) {
        $templateCache.put('tmpl/rangeSpinner.html',
            '<div class="rangespinner"> \
			<div> \
				<button type="button" ng-click="rangeMinusFunc()">-</button> \
				<input name="{{nameOfField}}" id="{{idOfField}}" type="text" range-min="{{rangeMin}}" range-step="{{rangeStep}}" range-max="{{rangeMax}}" ng-model="rangeModel" required> \
				<button type="button" ng-click="rangePlusFunc()">+</button>\
			</div> \
		</div>');
    }]);

var types = {
    'get': function (prop) {
        return Object.prototype.toString.call(prop);
    },
    'object': '[object Object]',
    'array': '[object Array]',
    'string': '[object String]',
    'boolean': '[object Boolean]',
    'number': '[object Number]'
}

/// Selects or deselects all checkboxes in a given form based on their id.
/// frm - The form that contains the checkboxes
/// checkBoxId - A substring that the ids of all the checkboxes should share 
function selectAll(frm, checkBoxId, check) {
    for (var i = 0; i < frm.elements.length; i++) {
        if (frm.elements[i].type === 'checkbox' && (frm.elements[i].id.match(checkBoxId) !== null)) {
            frm.elements[i].checked = check;
        }
    }
}

function showMessageOverlay(message, validationGroup, showComfirmationMessage, confirmationMessageText, outerPaneId, innerPaneId) {
    if (showComfirmationMessage) {
        confirmationMessageText = confirmationMessageText || "Are you sure?";
        if (!confirm(confirmationMessageText))
            return false;
    }

    //Make sure the page is valid
    var pageIsValid = performValidation(validationGroup);
    if (!pageIsValid)
        return false;

    message = message || "Loading ...";
    if (!outerPaneId) outerPaneId = "FreezePane";
    if (!innerPaneId) innerPaneId = "InnerFreezePane";
    var outerPane = document.getElementById(outerPaneId);
    var innerPane = document.getElementById(innerPaneId);
    if (outerPane) {
        outerPane.className = 'FreezePaneOn';
    }
    else {
        outerPane = document.createElement('div');
        outerPane.setAttribute('id', outerPaneId);
        outerPane.className = 'FreezePaneOn';

        innerPane = document.createElement('div');
        innerPane.setAttribute('id', innerPaneId);
        innerPane.className = 'InnerFreezePane';

        outerPane.appendChild(innerPane);

        document.getElementsByTagName("div")[0].appendChild(outerPane);
    }



    if (innerPane) innerPane.innerHTML = message;
    return true;
}


function hideMessageOverlay(outerPaneId) {
    if (!outerPaneId) outerPaneId = "FreezePane";
    var outerPane = document.getElementById(outerPaneId);
    if (outerPane) outerPane.className = 'FreezePaneOff';
}

function resizeParentFrame() {
    var frame = parent.document.getElementById("iFrameContent");
    if (frame) {
        if (typeof parent.resizeIframe === "function") { parent.resizeIframe(frame); }
    }
}


function highlightInvalidFields(validationGroup, highlightColor, defaultColor) {

    if (typeof (Page_Validators) !== "undefined") {
        var previousValidatorControl = "";
        for (var i = 0; i < Page_Validators.length; i++) {
            if (Page_Validators[i].validationGroup === validationGroup) {
                var controlToValidate = Page_Validators[i].controltovalidate;
                if (typeof (controlToValidate) === "string" && controlToValidate !== previousValidatorControl) {
                    var field = document.getElementById(controlToValidate);
                    if (field) {

                        ValidatorValidate(Page_Validators[i]);
                        if (!Page_Validators[i].isvalid)
                            field.style.backgroundColor = highlightColor;
                        else
                            field.style.backgroundColor = defaultColor;
                    }
                    previousValidatorControl = controlToValidate;
                }
            }
        }
    }
}

function performValidation(validationGroup) {
    if (validationGroup) {
        if (validationGroup !== '') {
            if (typeof (Page_Validators) !== "undefined") {
                for (var i = 0; i < Page_Validators.length; i++) {
                    if (Page_Validators[i].validationGroup === validationGroup) {
                        ValidatorValidate(Page_Validators[i]);
                        if (!Page_Validators[i].isvalid)
                            return false;
                    }
                }
            }
        }
    }
    return true;
}


function getScrollTop() {
    var scrollTop = document.body.scrollTop;

    if (scrollTop === 0) {
        if (window.pageYOffset)
            scrollTop = window.pageYOffset;
        else
            scrollTop = (document.body.parentElement) ? document.body.parentElement.scrollTop : 0;
    }
    return scrollTop;
}

function getDocHeight() {
    var D = document;
    return Math.max(
        Math.max(D.body.scrollHeight, D.documentElement.scrollHeight),
        Math.max(D.body.offsetHeight, D.documentElement.offsetHeight),
        Math.max(D.body.clientHeight, D.documentElement.clientHeight)
    );
}

function Querystring() {
    // get the query string, ignore the ? at the front.
    var querystring = location.search.substring(1, location.search.length);

    // parse out name/value pairs separated via &
    var args = querystring.split('&');

    // split out each name = value pair
    for (var i = 0; i < args.length; i++) {
        var pair = args[i].split('=');

        // Fix broken unescaping
        temp = unescape(pair[0]).split('+');
        name = temp.join(' ');

        temp = unescape(pair[1]).split('+');
        value = temp.join(' ');
        this[name] = value;
    }

    this.get = Querystring_get;
}

function Querystring_get(strKey, strDefault) {
    var value = this[strKey];

    if (value === null) {
        value = strDefault;
    }
    return value;
}

function checkTextBoxMaxLength(e, el, maxLength) {
    switch (e.keyCode) {
        case 37: // left
            return true;
        case 38: // up
            return true;
        case 39: // right
            return true;
        case 40: // down
            return true;
        case 8: // backspace
            return true;
        case 46: // delete
            return true;
        case 27: // escape
            el.value = '';
            return true;
    }
    return (el.value.length < maxLength);
}

function isArray(obj) {
    //returns true if it is an array
    return obj.constructor.toString().indexOf('Array') !== -1;
}

var safeConsole = {

    // console wrapper
    debug: true, // global debug on|off
    alertInstead: false, // may want to just drop, or alert instead
    log: function () {

        if (!safeConsole.debug) return false;
        if (typeof console === 'object' && typeof console.log !== "undefined")
            try {
                console.log.apply(this, arguments); // safari's console.log can't accept scope...
            } catch (e) {
                // so we loop instead.
                for (var i = 0, l = arguments.length; i < l; i++)
                    console.log(arguments[i]);
            }
        else {
            if (safeConsole.alertInstead) {
                var result = "";
                for (var i = 0, l = arguments.length; i < l; i++)
                    result += arguments[i] + " (" + typeof arguments[i] + ") ";

                alert(result);
            }
        }
    }
} // end console wrapper.

function UrlEncode(str) {
    var encodedHtml = escape(str);
    encodedHtml = encodedHtml.replace(/\//g, "%2F");
    encodedHtml = encodedHtml.replace(/\?/g, "%3F");
    encodedHtml = encodedHtml.replace(/=/g, "%3D");
    encodedHtml = encodedHtml.replace(/&/g, "%26");
    encodedHtml = encodedHtml.replace(/@/g, "%40");
    return encodedHtml;
}

function UrlDecode(str) {
    return unescape(str);
}

function getRandomString(length) {
    var chars = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXTZabcdefghiklmnopqrstuvwxyz";
    var string_length = length;
    var randomstring = '';
    for (var i = 0; i < string_length; i++) {
        var rnum = Math.floor(Math.random() * chars.length);
        randomstring += chars.substring(rnum, rnum + 1);
    }
    return randomstring;
}

function validEmail(str) {
    return str.match(/\w+([-+.']\w+)*@\w+([-.]\w+)*\.\w+([-.]\w)*/);
}

function trimStart(stringToTrim, charToRemove) {
    if (charToRemove === undefined) charToRemove = " ";

    while (stringToTrim[0] === charToRemove) {
        stringToTrim = stringToTrim.substring(1, stringToTrim.length);
    }
    return stringToTrim;
}

function trimEnd(stringToTrim, charToRemove) {
    if (charToRemove === undefined) charToRemove = " ";

    while (stringToTrim[stringToTrim.length - 1] === charToRemove) {
        stringToTrim = stringToTrim.substring(0, stringToTrim.length - 1);
    }
    return stringToTrim;
}

function padStart(padString, padWith, length) {
    var str = '' + padString;
    while (str.length < length) {
        str = padWith + str;
    }
    return str;
}

function padEnd(padString, padWith, length) {
    var str = '' + padString;
    while (str.length < length) {
        str = str + padWith;
    }
    return str;
}

String.prototype.endsWith = function (suffix) {
    return this.slice(-suffix.length) === suffix;
};

String.prototype.ensureEndsWith = function (suffix) {
    if (this.endsWith(suffix)) {
        return this;
    }
    else {
        return this.concat(suffix);
    }
};

String.prototype.startsWith = function (prefix) {
    return this.slice(0, prefix.length) === prefix;
};

String.prototype.ensureStartsWith = function (prefix) {
    if (this.startsWith(prefix)) {
        return this;
    }
    else {
        return prefix.concat(this);
    }
};

function validateEmail(data) {
    var emailRegex = /^(([^<>()[\]\\.,;:\s@\"]+(\.[^<>()[\]\\.,;:\s@\"]+)*)|(\".+\"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;
    if (emailRegex.test(data)) {
        return true;
    }
    return false;
}

function validatePostcode(data) {
    if (data) {
        data = data.toUpperCase();
    }
    var postcodeRegex = /^(GIR ?0AA|[A-PR-UWYZ]([0-9]{1,2}|([A-HK-Y][0-9]([0-9ABEHMNPRV-Y])?)|[0-9][A-HJKPS-UW]) ?[0-9][ABD-HJLNP-UW-Z]{2})$/;
    if (postcodeRegex.test(data)) {
        return true;
    }
    return false;
}

function isEmpty(map) {
    for (var key in map) {
        if (map.hasOwnProperty(key)) {
            return false;
        }
    }
    return true;
}

function postRender($timeout) {
    var def = {
        restrict: 'A',
        terminal: true,
        link: function (scope, elemnt, attrs) {
        }
    };

    return def;
}

