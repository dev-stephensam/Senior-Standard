(function () {
    angular.module('River').requires.push('checklist-model');
    angular.module('River').requires.push('ngFileUpload');

    angular.module('River').service('JobService', jobService);
    angular.module('River').controller('postAJobDirectoryCtrl', postAJobDirectoryCtrl);
  

    postAJobDirectoryCtrl.$inject = ['$document', '$q', '$filter', '$window', '$scope', '$http', '$timeout', 'Upload', 'JobService'];

    function postAJobDirectoryCtrl($document, $q, $filter, $window, $scope, $http, $timeout, Upload, jobService) {
        var vm = this;
        vm.Working = null;
        vm.IsPageValid = isPageValid;
        vm.Save = save;

        function isPageValid() {
            var results = true;

            function validate(el, val, type) {
                debugger;

                if (!vm.Data || vm.Data[val] == undefined || vm.Data[val] === "") {
                    $(el).addClass('error');

                    results = false;
                    return;
                }

                var value = vm.Data[val].replace(/_|-/g, '');
                if (type == "number" && value.length !== 11 || type == "email" && !value.toLowerCase().match(
                    /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/
                ) || type == "postcode" && !value.toLowerCase().match(/^[a-z]{1,2}\d[a-z\d]?\s*\d[a-z]{2}$/i)) {
                    $(el).addClass('error');

                    results = false;
                    return;
                }

                $(el).removeClass('error');

                return value;
            }

            validate('.telephone', 'Telephone', 'number'); 
            validate('.email', 'Email', 'email');
            validate('.validate', 'Job title', 'text');

            if (vm.Data && vm.Data['Job Contact Number']) validate('.job-contact-number', 'Job Contact Number', 'number');

            return results;
        }

        function save() {
            //if (!vm.IsPageValid()) {
            //    return;
            //}
            debugger;
            vm.Action = true;
            showMessageOverlay('Submitting Job.....');

            vm.Progress = 'Saving Form';
            var postData = angular.extend({}, vm.Data);
            postData.Data['Supporting Bonus'] = vm.Data['Supporting Bonus'] ? JSON.stringify(vm.Data['Supporting Bonus']) : "[]";
            //postData.Data['Fee'] = vm.Data.Data['Fee'] ? JSON.stringify(vm.Data.Data['Fee']) : "[]";

            jobService.postJob(postData.Data)
                .then((resp) => {
                    debugger;
                    if (resp.status != 200) {
                        vm.Message = 'Not successful';
                    }
                    else if (resp.status == 200) {
                        //var msg = 'Job submitted for approval';
                        Swal.fire({
                            title: "Successful!",
                            text: "Job submitted successfully.",
                            icon: "success"
                        });
                        hideMessageOverlay();
                        window.location.href = '/members-area';
                    }
                })
                .then(function (response) {
                    vm.Action = false;
                })
                .finally(function () {
                    hideMessageOverlay()
                });
        }
    }

    function jobService($q, $http) {
        return {
            postJob: postJob
        }

        function postJob(postData) {
            return $http.post('/api/pcapayment/postJob', postData);
        }
    }
})();