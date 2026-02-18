(function () {
    angular.module('River').controller('trainingBookingCtrl', trainingBookingCtrl);
    angular.module("River").requires.push('checklist-model');
    angular.module("River").requires.push('ngAnimate');
    angular.module("River").filter('removeSpaces', [function () {
        return function (string) {
            if (!angular.isString(string)) {
                return string;
            }
            return string.replace(/ |\/|-|&/g, '_').replace(/___/g, '_').toLowerCase();
        };
    }])
    trainingBookingCtrl.$inject = ['$q', '$filter', '$window', '$scope', '$http', '$timeout', 'baseUrl'];

    function trainingBookingCtrl($q, $filter, $window, $scope, $http, $timeout, baseUrl) {
        var vm = this;

        $scope.stage = "";
        $scope.formValidation = false;
        //vm.Form = [];
        vm.FormErrors = [];
        vm.IsComplete = isComplete;
        vm.Submit = submit;
        vm.ProcessPay = processPay;
        vm.cardElement = null;
        vm.addUserAsDelegate = addUserAsDelegate;
        vm.clearRadioSelection = clearRadioSelection;
        vm.AddDelegate = addDelegate;
        vm.removeSurveyorItem = removeSurveyorItem;
        var stripe = Stripe('pk_test_CXCrijITCEsGUbSbvifHePpA00w0yWouYV');
        vm.Form = {
            Delegate: {},
        };

        function activate() {
            showMessageOverlay();
            var qs = new Querystring(),
                data = vm.Form;

            if (!data) {
                
            } else {
                
            }

            hideMessageOverlay();
        }

        activate();

        function clearRadioSelection() {
            debugger;
            var getnode = document.getElementById("ticketNode");

            var elements = getnode.querySelectorAll('input');

            for (var i = 0; i < elements.length; i++) {
                if (elements[i].type == "radio") {
                    elements[i].checked = false;
                }
            }

            vm.Form.Occurences = {};
        }

        function addDelegate() {
            debugger;
            var item = angular.copy(vm.Form.Delegate);

            if (!vm.Form.OtherDelegates) {
                vm.Form.OtherDelegates = [];
            }

            vm.Form.OtherDelegates.push(item);
            //delete vm.Form.Delegate;
        }


        function removeSurveyorItem(arr, i) {
            arr.splice(i, 1);
        }

        function addUserAsDelegate() {

            var userFname = document.getElementById("ctl00_ctl00_CorePlaceHolder_DisplayPagePlaceHolder_ctl00_mainContent_ctl00_ctl00_ctl00_fName").value;
            var userLname = document.getElementById("ctl00_ctl00_CorePlaceHolder_DisplayPagePlaceHolder_ctl00_mainContent_ctl00_ctl00_ctl00_lName").value;
            var userEmail = document.getElementById("ctl00_ctl00_CorePlaceHolder_DisplayPagePlaceHolder_ctl00_mainContent_ctl00_ctl00_ctl00_BEmail").value;
            var userCompany = document.getElementById("ctl00_ctl00_CorePlaceHolder_DisplayPagePlaceHolder_ctl00_mainContent_ctl00_ctl00_ctl00_bAddress").value;
            var userTel = document.getElementById("ctl00_ctl00_CorePlaceHolder_DisplayPagePlaceHolder_ctl00_mainContent_ctl00_ctl00_ctl00_BTel").value;

            vm.Form.Delegate.DelegateFirstName = userFname;
            vm.Form.Delegate.DelegateLastName = userLname;
            vm.Form.Delegate.DelegateEmail = userEmail;
            vm.Form.Delegate.DelegateCompany = userCompany;
            vm.Form.Delegate.DelegateTelephone = userTel;

        }

        function isComplete() {
            debugger;
            //var price = document.getElementById("courseprice").value;
            //var memberPrice = document.getElementById("memberprice").value;
            //var nonMemberPrice = document.getElementById("nonmemberprice").value;

            vm.Form.BookerFirstName = document.getElementById("ctl00_ctl00_CorePlaceHolder_DisplayPagePlaceHolder_ctl00_mainContent_ctl00_ctl00_ctl00_fName").value;
            vm.Form.BookerLastName = document.getElementById("ctl00_ctl00_CorePlaceHolder_DisplayPagePlaceHolder_ctl00_mainContent_ctl00_ctl00_ctl00_lName").value;
            vm.Form.BookerEmail = document.getElementById("ctl00_ctl00_CorePlaceHolder_DisplayPagePlaceHolder_ctl00_mainContent_ctl00_ctl00_ctl00_BEmail").value;
            vm.Form.BookerCompany = document.getElementById("ctl00_ctl00_CorePlaceHolder_DisplayPagePlaceHolder_ctl00_mainContent_ctl00_ctl00_ctl00_bAddress").value;
            vm.Form.BookerTelephone = document.getElementById("ctl00_ctl00_CorePlaceHolder_DisplayPagePlaceHolder_ctl00_mainContent_ctl00_ctl00_ctl00_BTel").value;

            vm.Form.Member = document.getElementById('pcamember').value;


            vm.FormErrors.length = 0;   
            if (!vm.Form.Occurences) {
                vm.FormErrors.push("Please select an occurrence");
            }
            if (!vm.Form.Delegate.DelegateTitle) {
                vm.FormErrors.push("Please select a title");
            }
            if (!vm.Form.Delegate.DelegateFirstName) {
                vm.FormErrors.push("Please enter your delegate firstname");
            }
            if (!vm.Form.Delegate.DelegateLastName) {
                vm.FormErrors.push("Please enter your  delegate lastname");
            }
            if (!vm.Form.Delegate.DelegateEmail) {
                vm.FormErrors.push("Please enter your delegate email");
            }
            if (!vm.Form.Delegate.DelegateCompany) {
                vm.FormErrors.push("Please enter your delegate company");
            }
            if (!vm.Form.Delegate.DelegateTelephone) {
                vm.FormErrors.push("Please enter your delegate phone number");
            }

            if (!vm.Form.BookerFirstName) {
                vm.FormErrors.push("Please enter your firstname");
            }
            if (!vm.Form.BookerLastName) {
                vm.FormErrors.push("Please enter your lastname");
            }
            if (!vm.Form.BookerEmail) {
                vm.FormErrors.push("Please enter your email");
            }
            if (!vm.Form.BookerCompany) {
                vm.FormErrors.push("Please enter your company name");
            }
            if (!vm.Form.BookerTelephone) {
                vm.FormErrors.push("Please enter your phone number");
            }
            if (!vm.Form.Member) {
                vm.FormErrors.push("Please select member type");
            }

            if (vm.FormErrors.length > 0)
            {
                vm.FormErrors.ShowErrors = true;
            }

            if (vm.FormErrors.length)
            {
                return false;
            }
            else
            {
                vm.Form.Price = 0;
                angular.forEach(vm.Form.Occurences, function (item) {

                    var catVal = item.split('@')[1];
                    var memType = catVal.split('|');

                    if (vm.Form.Member == "Yes") {
                        var memPrice = memType[0];
                        vm.Form.Price += parseInt(memPrice.split('=')[1]);
                    }
                    else if (vm.Form.Member == "No") {
                        var nonMemPrice = memType[1];

                        vm.Form.Price += parseInt(nonMemPrice.split('=')[1]);
                    }

                });


                //vm.Form.Price = document.getElementById("courseprice").value;
                vm.Form.CourseTitle = document.getElementById("courseTitle").value;
                vm.Form.CourseId = document.getElementById("courseId").value;

                return true;
            }
        }

        function submit() {
            debugger;
            console.log('data', vm.Form);
            var til = document.getElementById("courseTitle").value;
            var coid = document.getElementById("courseId").value;
            var occuDate = vm.Form.Occurences;
            if (isComplete()) {

                var payform = document.getElementById("payForm");
                payform.style.display = 'block';

                // Set up Stripe.js and Elements to use in checkout form
                var elements = stripe.elements();
                var style = {
                    base: {
                        color: "#32325d",
                    }
                };

                vm.cardElement = elements.create("card", { style: style, hidePostalCode: true });
                vm.cardElement.mount("#card-element");

                vm.cardElement.on('change', function (event) {

                    let payBtn = document.getElementById('submit');
                    let displayError = document.getElementById('card-errors');
                    if (event.complete) {
                        // enable payment button
                        payBtn.removeAttribute('disabled');
                        displayError.textContent = "";

                    } else if (event.error) {
                        // show validation to customer                   
                        displayError.textContent = event.error.message;
                        payBtn.disabled = true;
                    }
                });


            }
        }


        function processPay() {
            debugger;
            showMessageOverlay('Processing Payment...');
            //vm.Form.Price = document.getElementById("courseprice").value;
            //vm.Form.CourseTitle = document.getElementById("courseTitle").value;
            //vm.Form.CourseId = document.getElementById("courseId").value;

            if (vm.Form.OtherDelegates) {
                vm.Form.OtherDelegates.push(vm.Form.Delegate);
            }
            else
            {
                vm.Form.OtherDelegates = [];
                vm.Form.OtherDelegates.push(vm.Form.Delegate);
            }

            var data = vm.Form;
            var postData = angular.extend({}, data);

            //stripe.createToken(vm.cardElement)
            //    .then(function (result) {
            //        // Handle result.error or result.token
            //        var def = $q.defer();
            //        debugger;

            //        if (result.error) {
            //            // Show the errors on the form
            //            hideMessageOverlay();
            //            alert(result.error.message);

            //        } else {
            //            // response contains id and card, which contains additional card details
            //            var token = result.token.id;

            //            var trainingCheckoutModel = {
            //                TrainingPackage: postData,
            //                StripeToken: token,
            //                Items: []
            //            };

            //            $http.post(baseUrl + "pca-training-pay/coursetraining", trainingCheckoutModel)
            //                .then(function (response) {
            //                    def.resolve(response);
            //                    var redir = response.data.redirectTo;
            //                    hideMessageOverlay();
            //                    window.location.href = redir;
            //                }, function () {
            //                    def.resolve();
            //                });

            //            return def.promise;
            //        }

            //    });

            stripe.createPaymentMethod({
                type: 'card',
                card: vm.cardElement,
                billing_details: {
                    // Include any additional collected billing details.
                    //name: 'Jenny Rosen',
                },
            }).then(function (result) {
                // Handle result.error or result.token
                debugger;

                if (result.error) {
                    // Show the errors on the form
                    hideMessageOverlay();
                    alert(result.error.message);

                } else {
                    // response contains id and card, which contains additional card details
                    var pId = result.paymentMethod.id;

                    var StripePaymentLoad = {
                        payment_method_id: pId,
                        amount: vm.Form.Price,
                        Source: "Tranining course - " + vm.Form.CourseTitle,
                    };

                    return $.post("/api/pca-training-pay/ctrainStripPay", StripePaymentLoad)
                        .then(function (response) {
                            handleServerResponse(response);
                        });
                }

            });

            // post('api/pca-pay/invoice', selectedPayments);
        }

         function handleServerResponse(response) {
             debugger;
             var data = vm.Form;
             var postData = angular.extend({}, data);

            if (response.error) {
                // Show error from server on payment form
            } else if (response.requires_action) {
                // Use Stripe.js to handle required card action
                if (response.status == "requires_action") {
                    stripe.handleCardAction(
                        response.payment_intent_client_secret
                    ).then(handleStripeJsResult);
                }
                else if (response.status == "requires_confirmation") {
                    stripe.confirmCardPayment(
                        response.payment_intent_client_secret
                    ).then(handleStripeJsResult);
                }

            } else if (response.status == "success") {
                // Show success message
                var trainingCheckoutModel = {
                    TrainingPackage: postData,
                    Source: "Tranining course - " + vm.Form.CourseTitle,
                    PaymentIntentId: result.paymentIntent.id
                };

                return $.post("/api/pca-training-pay/coursetraining", trainingCheckoutModel)
                    .then(function (response) {
                        if (response.code == 200) {
                            var redir = response.redirectTo;
                            hideMessageOverlay();
                            window.location.href = redir;
                        }
                        else if (response.code == 700) {
                            hideMessageOverlay();
                            alert(response.message)
                        }
                    }, function () {
                    });
            }
        }

        function handleStripeJsResult(result) {
            debugger;
            var data = vm.Form;
            var postData = angular.extend({}, data);
            if (result.error) {
                // Show error in payment form
            } else {
                // The card action has been handled
                // The PaymentIntent can be confirmed again on the server
                var StripePaymentLoad = {
                    Source: "Tranining course - " + vm.Form.CourseTitle,
                    PaymentIntentId: result.paymentIntent.id,
                    amount: vm.Form.Price,
                };

                if (result.paymentIntent.status == "requires_capture") {

                    var trainingCheckoutModel = {
                        TrainingPackage: postData,
                        Source: "Tranining course - " + vm.Form.CourseTitle,
                        PaymentIntentId: result.paymentIntent.id
                    };

                    return $.post("/api/pca-training-pay/coursetraining", trainingCheckoutModel)
                        .then(function (response) {
                            if (response.code == 200) {
                                var redir = response.redirectTo;
                                hideMessageOverlay();
                                window.location.href = redir;
                            }
                            else if (response.code == 700) {
                                hideMessageOverlay();
                                alert(response.message)
                            }
                        }, function () {
                        });
                }
                else if (result.paymentIntent.status == "requires_confirmation" || result.paymentIntent.status == "requires_action") {

                    return $.post("/api/pca-training-pay/ctrainStripPay", StripePaymentLoad)
                        .then(function (confirmResult) {
                            return confirmResult;
                        }).then(handleServerResponse);
                }
            };
        }

        // Navigation functions
        $scope.next = function (stage) {
            debugger;
            //$scope.direction = 1;
            //$scope.stage = stage;
            $scope.formValidation = true;

            if (!vm.Form.Occurences || Object.keys(vm.Form.Occurences).length === 0) {
                $scope.formValidation = false;
            }

            //if (stage == "stage1") {

            //    if (!vm.Form.Delegate.DelegateTitle && !vm.Form.Delegate.DelegateFirstName && !vm.Form.Delegate.DelegateLastName && !vm.Form.Delegate.DelegateEmail && !vm.Form.Delegate.DelegateCompany && !vm.Form.Delegate.DelegateTelephone ) {
            //        $scope.formValidation = false;
            //    }
            //}

            //if ($scope.multiStepForm.$valid) {
            //    $scope.direction = 1;
            //    $scope.stage = stage;
            //    $scope.formValidation = false;
            //}

            if ($scope.formValidation) {
                $scope.direction = 1;
                $scope.stage = stage;
                $scope.formValidation = false;
            }
        };

        $scope.back = function (stage) {
            debugger;
            $scope.direction = 0;
            $scope.stage = stage;
        };
    }
})();