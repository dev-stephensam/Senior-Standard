(function () {
	var cartId = $('input[id$=hdnCartId]').val();
	var cartUrl = $('input[id$=hdnCartUrl]').val();
	
	angular.module('River')
		.constant('baseUrl', '/api/cart') // Define baseUrl
		.factory('PcaCartDefaults', CartDefaults)
		.factory('PcaCartService', CartService);

	CartService.$inject = ['$http', '$filter', '$window', 'baseUrl', 'PcaCartDefaults'];

	function CartDefaults() {
		return {
			CartId: cartId || 0,
			CartId: cartId || 0,
			CartUrl: cartUrl || 'cart',
			GetCartId: function () {
				return $('input[id$=hdnCartId]').val();
			},
			GetCartUrl: function () {
				return $('input[id$=hdnCartUrl]').val();
			},
			GetStripeKey: function () {
				return $('input[id$=hdnStripePublicKey]').val();
			}
		};
	}

	function CartService($http, $filter, $window, baseUrl, CartDefaults) {
		
		return {
			getCart: getCart,
			deleteItem: deleteItem,
			applyVoucherCode: applyVoucherCode,
			getAvailablePaymentProviders: getAvailablePaymentProviders,
			initiatePayment: initiatePayment,
			initiateDirectDebit: initiateDirectDebit,
			generateInvoice: generateInvoice,
			addItemsToCart: addItemsToCart
		};

		function addItemsToCart(items, resetCart) {
			
			var addableItems = $filter('filter')(items, function (actual) { return actual.ItemId || actual.itemId; });
			var unaddableItems = $filter('filter')(items, function (actual) { return !actual.ItemId && !actual.itemId; })
			if (unaddableItems.length > 0) {
				alert('Some items cannot be added to the cart');
			}
			if (addableItems.length === 0) {
				return;
			}

			return $http.post(baseUrl + 'cart/' + CartDefaults.GetCartId() + '/items?clearCart=' + (resetCart || false), addableItems)
				.then(function (response) {
					return response.data;
					//window.location.href = CartDefaults.GetCartUrl();
				}, function (err) {
					return err;
				});
		}

		function deleteItem(item) {
			return $http.delete(baseUrl + 'cart/' + CartDefaults.GetCartId() + '/items/' + item.CartDetailId)
				.then(function (response) {
					return response.data;
				}, function (err) {
					return err;
				});
		}

		function applyVoucherCode(voucherCode) {
			return $http.post(baseUrl + 'cart/' + CartDefaults.CartId + '/voucher', JSON.stringify(voucherCode))
				.then(function (response) {
					return response.data;
				}, function (err) {
					return err;
				});
		}


		function initiatePayment(model) {
			post('api/bira-payment/pay', model);

		}

		function generateInvoice(model) {
			post('api/pay/invoice', model);
			//$http.get(baseUrl + 'payment/link')
			//   .then(function (response) {
			//       post(response.data + '?initiate=' + provider);
			//   });
		}

		function getCart(id) {
			
			var cart = id || 0;
			return $http.get(baseUrl + 'cart/' + cart)
				.then(function (response) {
					return response.data;
				}, function (err) {
					return err;
				});
		}

		function getAvailablePaymentProviders() {
			return $http.get(baseUrl + 'payment-providers')
				.then(function (response) {
					return response.data;
				}, function (err) {
					return err;
				});
		}

		function initiateDirectDebit() {
			post(baseUrl + 'payment/gocardless/pay');
		}

		function post(path, params, method) {
			method = method || "post"; // Set method to post by default if not specified.

			// The rest of this code assumes you are not using a library.
			// It can be made less wordy if you use one.
			var form = document.createElement("form");
			form.setAttribute("method", method);
			form.setAttribute("action", path);

			for (var key in params) {
				if (params.hasOwnProperty(key)) {
					var hiddenField = document.createElement("input");
					hiddenField.setAttribute("type", "hidden");
					hiddenField.setAttribute("name", key);
					hiddenField.setAttribute("value", params[key]);
					form.appendChild(hiddenField);
				}
			}

			document.body.appendChild(form);
			form.submit();
		}
	}

	

})();